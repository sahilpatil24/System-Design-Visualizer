package com.sdv.api.diagram;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sdv.api.diagram.dto.DiagramRequest;
import com.sdv.api.diagram.dto.DiagramResponse;
import com.sdv.api.diagram.dto.DiagramSummary;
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
        diagram.setShareCode(null);
        diagramRepository.save(diagram);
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
                result.add(new DiagramSummary(d.getId(), d.getName(), d.getUpdatedAt(), false)));
        List<Long> sharedIds = collaboratorRepository.findByUserId(userId).stream()
                .map(DiagramCollaborator::getDiagramId).toList();
        diagramRepository.findAllById(sharedIds).forEach(d ->
                result.add(new DiagramSummary(d.getId(), d.getName(), d.getUpdatedAt(), true)));
        result.sort(Comparator.comparing(DiagramSummary::getUpdatedAt).reversed());
        return result;
    }

    public DiagramResponse get(Long id, String username) {
        Diagram diagram = findOwnedOrThrow(id, username);
        return toResponse(diagram);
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
        return toResponse(diagram);
    }

    public DiagramResponse update(Long id, DiagramRequest request, String username) {
        Diagram diagram = findOwnedOrThrow(id, username);
        if (request.getBaseVersion() != null && !request.getBaseVersion().equals(diagram.getVersion())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This diagram was changed by someone else. Reload to get the latest version.");
        }
        diagram.setName(request.getName());
        diagram.setNodesJson(writeJson(request.getNodes()));
        diagram.setEdgesJson(writeJson(request.getEdges()));
        diagram.setUpdatedAt(Instant.now());
        try {
            diagram = diagramRepository.saveAndFlush(diagram);
        } catch (ObjectOptimisticLockingFailureException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This diagram was changed by someone else. Reload to get the latest version.");
        }
        return toResponse(diagram);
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

    private DiagramResponse toResponse(Diagram d) {
        return new DiagramResponse(
                d.getId(), d.getName(), readJson(d.getNodesJson()), readJson(d.getEdgesJson()),
                d.getCreatedAt(), d.getUpdatedAt(), d.getVersion()
        );
    }

    public DiagramSummary rename(Long id, String newName, String username) {
        Diagram diagram = findOwnerOrThrow(id, username);
        diagram.setName(newName);
        diagram.setUpdatedAt(Instant.now());
        diagramRepository.save(diagram);
        return new DiagramSummary(diagram.getId(), diagram.getName(), diagram.getUpdatedAt());
    }
}
