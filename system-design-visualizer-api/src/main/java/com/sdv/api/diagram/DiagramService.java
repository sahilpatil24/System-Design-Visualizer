package com.sdv.api.diagram;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sdv.api.diagram.dto.DiagramPreviewEdge;
import com.sdv.api.diagram.dto.DiagramPreviewNode;
import com.sdv.api.diagram.dto.DiagramRequest;
import com.sdv.api.diagram.dto.DiagramResponse;
import com.sdv.api.diagram.dto.DiagramSummary;
import com.sdv.api.diagram.dto.DiagramVersionResponse;
import com.sdv.api.user.User;
import com.sdv.api.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.ArrayList;
import java.util.Comparator;
import java.security.SecureRandom;
import java.util.Locale;
import org.springframework.transaction.annotation.Transactional;
import com.sdv.api.diagram.dto.ShareResponse;
import org.springframework.orm.ObjectOptimisticLockingFailureException;

@Service
public class DiagramService {

    private final DiagramRepository diagramRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper; // Jackson's JSON <-> Java converter, auto-provided by Spring Boot
    private final DiagramCollaboratorRepository collaboratorRepository;
    private final JoinRateLimiter joinRateLimiter;
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String STATE_MARKER = "_sdvState";
    private static final int STATE_VERSION = 1;
    private static final int MAX_HISTORY = 50;

    public DiagramService(
            DiagramRepository diagramRepository,
            UserRepository userRepository,
            ObjectMapper objectMapper,
            DiagramCollaboratorRepository collaboratorRepository,
            JoinRateLimiter joinRateLimiter
    ) {
        this.diagramRepository = diagramRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.collaboratorRepository = collaboratorRepository;
        this.joinRateLimiter = joinRateLimiter;
    }

    public ShareResponse enableSharing(Long id, String username) {
        Diagram diagram = findOwnerOrThrow(id, username);
        if (diagram.getShareCode() == null) {
            diagram.setNodesJson(writeJson(stateWithSnapshot(diagram)));
            diagram.setShareCode(generateUniqueCode());
            diagramRepository.save(diagram);
        }
        return new ShareResponse(diagram.getShareCode());
    }

    private String generateUniqueCode() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        String code;
        do {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 8; i++) {
                sb.append(chars.charAt(RANDOM.nextInt(chars.length())));
            }
            code = sb.toString();
        } while (diagramRepository.existsByShareCode(code));
        return code;
    }

    public Long joinByCode(String code, String username) {
        joinRateLimiter.check(username);
        Diagram diagram = diagramRepository.findByShareCode(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "That share code isn't valid. Check the code and try again."));
        Long userId = resolveUserId(username);
        if (!diagram.getOwnerId().equals(userId) && !collaboratorRepository.existsByDiagramIdAndUserId(diagram.getId(), userId)) {
            collaboratorRepository.save(new DiagramCollaborator(diagram.getId(), userId));
        }
        return diagram.getId();
    }

    @Transactional
    public void disableSharing(Long id, String username) {
        Diagram diagram = findOwnerOrThrow(id, username);
        if (diagram.getShareCode() != null) {
            diagram.setNodesJson(writeJson(stateWithSnapshot(diagram)));
            diagram.setShareCode(null);
            diagramRepository.save(diagram);
        }
        collaboratorRepository.deleteByDiagramId(id);
    }

    // The JwtAuthenticationFilter only put a *username* into Spring
    // Security's context (see CustomUserDetailsService) — we look up the
    // matching User row here whenever we need their numeric id.
    private Long resolveUserId(String username) {
        return userRepository.findByUsername(username)
                .map(User::getId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Your account could not be verified. Please sign in again."));
    }

    public List<DiagramSummary> listForUser(String username) {
        Long userId = resolveUserId(username);
        List<DiagramSummary> result = new ArrayList<>();
        diagramRepository.findByOwnerId(userId).forEach(d ->
                result.add(toSummary(d, false, true)));
        List<Long> sharedIds = collaboratorRepository.findByUserId(userId).stream()
                .map(DiagramCollaborator::getDiagramId).toList();
        diagramRepository.findAllById(sharedIds).forEach(d ->
                result.add(toSummary(d, true, false)));
        result.sort(Comparator.comparing(DiagramSummary::getUpdatedAt).reversed());
        return result;
    }

    public List<DiagramSummary> listPublic(String query) {
        String normalized = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return diagramRepository.findAll().stream()
                .filter(diagram -> isPublic(readJson(diagram.getNodesJson())))
                .filter(diagram -> matchesQuery(diagram, normalized))
                .sorted(Comparator.comparing(Diagram::getUpdatedAt).reversed())
                .limit(50)
                .map(diagram -> toSummary(diagram, false, false))
                .toList();
    }

    public List<DiagramSummary> listPublicForOwner(Long ownerId) {
        return diagramRepository.findByOwnerId(ownerId).stream()
                .filter(diagram -> isPublic(readJson(diagram.getNodesJson())))
                .sorted(Comparator.comparing(Diagram::getUpdatedAt).reversed())
                .map(diagram -> toSummary(diagram, false, false))
                .toList();
    }

    public DiagramResponse get(Long id, String username) {
        Diagram diagram = findOwnedOrThrow(id, username);
        return toResponse(diagram, diagram.getOwnerId().equals(resolveUserId(username)));
    }

    public DiagramResponse getPublic(Long id) {
        Diagram diagram = diagramRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "That public diagram couldn't be found."));
        if (!isPublic(readJson(diagram.getNodesJson()))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "That public diagram couldn't be found.");
        }
        return toResponse(diagram, false);
    }

    public DiagramResponse create(DiagramRequest request, String username) {
        Long ownerId = resolveUserId(username);
        Diagram diagram = new Diagram(
                request.getName(),
                ownerId,
                writeJson(request.getNodes()),
                writeJson(request.getEdges())
        );
        diagramRepository.save(diagram);
        return toResponse(diagram, true);
    }

    public DiagramResponse update(Long id, DiagramRequest request, String username) {
        Diagram diagram = findOwnedOrThrow(id, username);
        if (request.getBaseVersion() != null && !request.getBaseVersion().equals(diagram.getVersion())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This diagram was changed by someone else. Reload to get the latest version.");
        }
        JsonNode previousState = readJson(diagram.getNodesJson());
        ArrayNode history = historyWithSnapshot(diagram, previousState);
        diagram.setNodesJson(writeJson(state(request.getNodes(), history, isPublic(previousState))));
        diagram.setName(request.getName());
        diagram.setEdgesJson(writeJson(request.getEdges()));
        diagram.setUpdatedAt(Instant.now());
        try {
            diagram = diagramRepository.saveAndFlush(diagram);
        } catch (ObjectOptimisticLockingFailureException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This diagram was changed by someone else. Reload to get the latest version.");
        }
        return toResponse(diagram, diagram.getOwnerId().equals(resolveUserId(username)));
    }

    public DiagramResponse setVisibility(Long id, boolean makePublic, String username) {
        Diagram diagram = findOwnerOrThrow(id, username);
        JsonNode currentState = readJson(diagram.getNodesJson());
        if (isPublic(currentState) == makePublic) return toResponse(diagram, true);
        diagram.setNodesJson(writeJson(state(currentNodes(currentState), historyWithSnapshot(diagram, currentState), makePublic)));
        diagram.setUpdatedAt(Instant.now());
        try {
            return toResponse(diagramRepository.saveAndFlush(diagram), true);
        } catch (ObjectOptimisticLockingFailureException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This diagram changed while you were editing. Reload it and try again.");
        }
    }

    public List<DiagramVersionResponse> listVersions(Long id, String username) {
        Diagram diagram = findOwnedOrThrow(id, username);
        JsonNode storedNodes = readJson(diagram.getNodesJson());
        List<DiagramVersionResponse> versions = new ArrayList<>();
        versions.add(new DiagramVersionResponse(diagram.getVersion(), diagram.getUpdatedAt(), diagram.getName(),
                currentNodes(storedNodes), readJson(diagram.getEdgesJson()), true));
        for (JsonNode version : historyFrom(storedNodes)) {
            versions.add(new DiagramVersionResponse(
                    version.path("version").asLong(),
                    Instant.parse(version.path("savedAt").asText()),
                    version.path("name").asText(diagram.getName()),
                    version.path("nodes"),
                    version.path("edges"),
                    false
            ));
        }
        versions.sort(Comparator.comparing(DiagramVersionResponse::savedAt).reversed());
        return versions;
    }

    public DiagramResponse restoreVersion(Long id, Long versionNumber, String username) {
        Diagram diagram = findOwnedOrThrow(id, username);
        JsonNode storedNodes = readJson(diagram.getNodesJson());
        JsonNode selected = null;
        for (JsonNode version : historyFrom(storedNodes)) {
            if (version.path("version").asLong(Long.MIN_VALUE) == versionNumber) {
                selected = version;
                break;
            }
        }
        if (selected == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "That saved version couldn't be found.");
        }
        DiagramRequest request = new DiagramRequest();
        request.setName(selected.path("name").asText(diagram.getName()));
        request.setNodes(selected.path("nodes"));
        request.setEdges(selected.path("edges"));
        request.setBaseVersion(diagram.getVersion());
        return update(id, request, username);
    }

    public void delete(Long id, String username) {
        Diagram diagram = findOwnerOrThrow(id, username);
        diagramRepository.delete(diagram);
    }

    private Diagram findOwnedOrThrow(Long id, String username) {
        Long userId = resolveUserId(username);
        Diagram diagram = diagramRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Diagram not found"));
        boolean isOwner = diagram.getOwnerId().equals(userId);
        boolean isCollaborator = collaboratorRepository.existsByDiagramIdAndUserId(id, userId);
        if (!isOwner && !isCollaborator) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Diagram not found");
        }
        return diagram;
    }

    // Used by DiagramReviewService — same ownership check as get()/update()/delete(),
    // just returns the raw entity instead of a DTO.
    public Diagram getOwnedEntity(Long id, String username) {
        return findOwnedOrThrow(id, username);
    }

    public boolean canAccess(Long diagramId, String username) {
        Long userId = resolveUserId(username);
        return diagramRepository.findById(diagramId)
                .map(d -> d.getOwnerId().equals(userId)
                        || collaboratorRepository.existsByDiagramIdAndUserId(diagramId, userId))
                .orElse(false);
    }

    private Diagram findOwnerOrThrow(Long id, String username) {
        Long userId = resolveUserId(username);
        return diagramRepository.findByIdAndOwnerId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Diagram not found"));
    }

    private String writeJson(JsonNode node) {
        try {
            return objectMapper.writeValueAsString(node);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "The diagram contains information that couldn't be saved. Check it and try again.");
        }
    }

    private JsonNode readJson(String json) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "The saved diagram couldn't be read. Please try again or contact support.");
        }
    }

    private DiagramResponse toResponse(Diagram d, boolean isOwner) {
        JsonNode storedNodes = readJson(d.getNodesJson());
        return new DiagramResponse(
                d.getId(), d.getName(), currentNodes(storedNodes), readJson(d.getEdgesJson()),
                d.getCreatedAt(), d.getUpdatedAt(), d.getVersion(), isPublic(storedNodes), isOwner
        );
    }

    public DiagramSummary rename(Long id, String newName, String username) {
        Diagram diagram = findOwnerOrThrow(id, username);
        JsonNode currentState = readJson(diagram.getNodesJson());
        diagram.setNodesJson(writeJson(state(currentNodes(currentState), historyWithSnapshot(diagram, currentState), isPublic(currentState))));
        diagram.setName(newName);
        diagram.setUpdatedAt(Instant.now());
        diagramRepository.save(diagram);
        return toSummary(diagram, false, true);
    }

    public JsonNode getCurrentNodes(Diagram diagram) {
        return currentNodes(readJson(diagram.getNodesJson()));
    }

    private DiagramSummary toSummary(Diagram diagram, boolean shared, boolean owner) {
        JsonNode storedNodes = readJson(diagram.getNodesJson());
        return new DiagramSummary(diagram.getId(), diagram.getName(), diagram.getUpdatedAt(), shared,
                isPublic(storedNodes), owner, previewNodes(currentNodes(storedNodes)),
                previewEdges(readJson(diagram.getEdgesJson())));
    }

    private List<DiagramPreviewNode> previewNodes(JsonNode nodes) {
        List<DiagramPreviewNode> preview = new ArrayList<>();
        if (!nodes.isArray()) return preview;
        for (JsonNode node : nodes) {
            preview.add(new DiagramPreviewNode(
                    node.path("id").asText(),
                    node.at("/data/label").asText(node.path("id").asText("Component")),
                    node.at("/data/componentType").asText("component"),
                    node.at("/position/x").asDouble(),
                    node.at("/position/y").asDouble()
            ));
        }
        return preview;
    }

    private boolean matchesQuery(Diagram diagram, String query) {
        if (query.isEmpty() || diagram.getName().toLowerCase(Locale.ROOT).contains(query)) return true;
        return previewNodes(currentNodes(readJson(diagram.getNodesJson()))).stream()
                .anyMatch(node -> node.label().toLowerCase(Locale.ROOT).contains(query)
                        || node.componentType().toLowerCase(Locale.ROOT).contains(query));
    }

    private List<DiagramPreviewEdge> previewEdges(JsonNode edges) {
        List<DiagramPreviewEdge> preview = new ArrayList<>();
        if (!edges.isArray()) return preview;
        for (JsonNode edge : edges) {
            preview.add(new DiagramPreviewEdge(edge.path("source").asText(), edge.path("target").asText(),
                    edge.path("label").asText("")));
        }
        return preview;
    }

    private JsonNode currentNodes(JsonNode stored) {
        return isEnvelope(stored) ? stored.path("nodes") : stored;
    }

    private boolean isEnvelope(JsonNode stored) {
        return stored.isObject() && stored.path(STATE_MARKER).asInt(-1) == STATE_VERSION;
    }

    private boolean isPublic(JsonNode stored) {
        return isEnvelope(stored) && stored.path("isPublic").asBoolean(false);
    }

    private ArrayNode historyFrom(JsonNode stored) {
        ArrayNode history = objectMapper.createArrayNode();
        if (isEnvelope(stored) && stored.path("history").isArray()) {
            stored.path("history").forEach(item -> history.add(item.deepCopy()));
        }
        return history;
    }

    private ArrayNode historyWithSnapshot(Diagram diagram, JsonNode stored) {
        ArrayNode history = historyFrom(stored);
        history.add(snapshot(diagram));
        while (history.size() > MAX_HISTORY) history.remove(0);
        return history;
    }

    private ObjectNode stateWithSnapshot(Diagram diagram) {
        JsonNode stored = readJson(diagram.getNodesJson());
        return state(currentNodes(stored), historyWithSnapshot(diagram, stored), isPublic(stored));
    }

    private ObjectNode state(JsonNode nodes, ArrayNode history, boolean isPublic) {
        ObjectNode stored = objectMapper.createObjectNode();
        stored.put(STATE_MARKER, STATE_VERSION);
        stored.set("nodes", nodes.deepCopy());
        stored.set("history", history);
        stored.put("isPublic", isPublic);
        return stored;
    }

    private ObjectNode snapshot(Diagram diagram) {
        ObjectNode snapshot = objectMapper.createObjectNode();
        snapshot.put("version", diagram.getVersion() == null ? 0L : diagram.getVersion());
        snapshot.put("savedAt", diagram.getUpdatedAt().toString());
        snapshot.put("name", diagram.getName());
        snapshot.set("nodes", currentNodes(readJson(diagram.getNodesJson())).deepCopy());
        snapshot.set("edges", readJson(diagram.getEdgesJson()).deepCopy());
        return snapshot;
    }
}
