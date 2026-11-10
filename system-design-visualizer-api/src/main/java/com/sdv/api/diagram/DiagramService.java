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
import com.sdv.api.diagram.dto.ShareResponse;

@Service
public class DiagramService {

    private final DiagramRepository diagramRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper; // Jackson's JSON <-> Java converter, auto-provided by Spring Boot
    // add these two fields + update the constructor to accept the new repository:
    private final DiagramCollaboratorRepository collaboratorRepository;

    public DiagramService(
            DiagramRepository diagramRepository,
            UserRepository userRepository,
            ObjectMapper objectMapper,
            DiagramCollaboratorRepository collaboratorRepository
    ) {
        this.diagramRepository = diagramRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.collaboratorRepository = collaboratorRepository;
    }

    //methods for unique code generation and sharing diagrams with collaborators will be added here in the future.
    // add this: generates and saves a random 6-character code. Only the OWNER
// can turn sharing on for their own diagram — collaborators can't re-share
// it further, at least not in this first version.
public ShareResponse enableSharing(Long id, String username) {
    Diagram diagram = findOwnedOrThrow(id, username); // existing owner-only check, reused as-is
    if (diagram.getShareCode() == null) {
        diagram.setShareCode(generateUniqueCode());
        diagramRepository.save(diagram);
    }
    return new ShareResponse(diagram.getShareCode());
}

// Keeps generating until it lands on one nobody's using yet — with a
// 6-character alphanumeric code, collisions are rare, but "rare" isn't
// "impossible," so we actually check rather than assume.
private String generateUniqueCode() {
    String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I — easy to misread out loud
    String code;
    do {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            sb.append(chars.charAt((int) (Math.random() * chars.length())));
        }
        code = sb.toString();
    } while (diagramRepository.existsByShareCode(code));
    return code;
}

// Called when someone submits a code. Validates it, then records THIS
// user as a permanent collaborator on that diagram — this is the actual
// access grant, not just a one-time bypass.
public Long joinByCode(String code, String username) {
    Diagram diagram = diagramRepository.findByShareCode(code)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invalid or expired code"));
    Long userId = resolveUserId(username);

    // Owner joining their own code, or an existing collaborator rejoining,
    // is a harmless no-op — don't create duplicate rows.
    if (!diagram.getOwnerId().equals(userId) && !collaboratorRepository.existsByDiagramIdAndUserId(diagram.getId(), userId)) {
        collaboratorRepository.save(new DiagramCollaborator(diagram.getId(), userId));
    }
    return diagram.getId();
}

    // public DiagramService(DiagramRepository diagramRepository, UserRepository userRepository, ObjectMapper objectMapper) {
    //     this.diagramRepository = diagramRepository;
    //     this.userRepository = userRepository;
    //     this.objectMapper = objectMapper;
    // }

    // The JwtAuthenticationFilter only put a *username* into Spring
    // Security's context (see CustomUserDetailsService) — we look up the
    // matching User row here whenever we need their numeric id.
    private Long resolveUserId(String username) {
        return userRepository.findByUsername(username)
                .map(User::getId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unknown user"));
    }

    public List<DiagramSummary> listForUser(String username) {
        Long ownerId = resolveUserId(username);
        return diagramRepository.findByOwnerId(ownerId).stream()
                .map(d -> new DiagramSummary(d.getId(), d.getName(), d.getUpdatedAt()))
                .toList();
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
        diagram.setName(request.getName());
        diagram.setNodesJson(writeJson(request.getNodes()));
        diagram.setEdgesJson(writeJson(request.getEdges()));
        diagram.setUpdatedAt(Instant.now());
        diagramRepository.save(diagram);
        return toResponse(diagram);
    }

    public void delete(Long id, String username) {
        Diagram diagram = findOwnedOrThrow(id, username);
        diagramRepository.delete(diagram);
    }

    // Shared by get/update/delete: loads the diagram only if it exists AND
    // belongs to the requesting user. This is the check that stops one
    // user from reading or editing another user's diagrams just by
    // guessing an id in the URL.
    // Renamed in spirit (still called findOwnedOrThrow to avoid renaming it
    // everywhere else in this file) but now checks TWO things: is this user
    // the owner, OR are they a recorded collaborator on this diagram? Either
    // one grants access. Guessing a random diagram ID with no invite still
    // fails — this is the check that closes the security gap discussed above.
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

    private String writeJson(JsonNode node) {
        try {
            return objectMapper.writeValueAsString(node);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid diagram data");
        }
    }

    private JsonNode readJson(String json) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Corrupted diagram data");
        }
    }

    private DiagramResponse toResponse(Diagram d) {
        return new DiagramResponse(
                d.getId(), d.getName(), readJson(d.getNodesJson()), readJson(d.getEdgesJson()),
                d.getCreatedAt(), d.getUpdatedAt()
        );
    }

    public DiagramSummary rename(Long id, String newName, String username) {
    Diagram diagram = findOwnedOrThrow(id, username);
    diagram.setName(newName);
    diagram.setUpdatedAt(Instant.now());
    diagramRepository.save(diagram);
    return new DiagramSummary(diagram.getId(), diagram.getName(), diagram.getUpdatedAt());
}
}
