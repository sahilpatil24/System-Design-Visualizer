package com.sdv.api.diagram;

import com.sdv.api.review.ReviewResponse;
import com.sdv.api.review.DiagramReviewService;
import com.sdv.api.diagram.dto.RenameRequest;
import com.sdv.api.diagram.dto.DiagramRequest;
import com.sdv.api.diagram.dto.DiagramResponse;
import com.sdv.api.diagram.dto.DiagramSummary;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.sdv.api.diagram.dto.ShareResponse;
import com.sdv.api.diagram.dto.JoinRequest;
import com.sdv.api.diagram.dto.VisibilityRequest;
import com.sdv.api.diagram.dto.DiagramVersionResponse;

import java.util.List;

// Every method here takes an `Authentication` parameter — Spring Security
// injects this automatically for any authenticated request. Because our
// SecurityConfig requires a valid JWT for everything under /api/diagrams,
// by the time a request reaches these methods we already know who's
// making it: authentication.getName() returns the username the
// JwtAuthenticationFilter set earlier in the request's lifecycle.
@RestController
@RequestMapping("/api/diagrams")
public class DiagramController {

    private final DiagramService diagramService;
    private final DiagramReviewService diagramReviewService;

    public DiagramController(DiagramService diagramService, DiagramReviewService diagramReviewService) {
        this.diagramService = diagramService;
        this.diagramReviewService = diagramReviewService;
    }

    @PostMapping("/{id}/review")
    public ReviewResponse review(@PathVariable Long id,
                                @RequestParam(name = "force", defaultValue = "false") boolean force,
                                Authentication authentication) {
        return diagramReviewService.review(id, authentication.getName(), force);
    }

    @GetMapping("/{id}/review")
    public ResponseEntity<ReviewResponse> getReview(@PathVariable Long id, Authentication authentication) {
        return diagramReviewService.getCachedReview(id, authentication.getName())
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }


    @PostMapping("/{id}/share")
    public ShareResponse enableSharing(@PathVariable Long id, Authentication authentication) {
        return diagramService.enableSharing(id, authentication.getName());
    }

    @PostMapping("/join")
    public java.util.Map<String, Long> join(@Valid @RequestBody JoinRequest request, Authentication authentication) {
        Long diagramId = diagramService.joinByCode(request.getCode(), authentication.getName());
        return java.util.Map.of("diagramId", diagramId);
    }

    @DeleteMapping("/{id}/share")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void disableSharing(@PathVariable Long id, Authentication authentication) {
        diagramService.disableSharing(id, authentication.getName());
    }

    @PatchMapping("/{id}/visibility")
    public DiagramResponse setVisibility(@PathVariable Long id, @Valid @RequestBody VisibilityRequest request,
                                         Authentication authentication) {
        return diagramService.setVisibility(id, request.isPublic(), authentication.getName());
    }

    @GetMapping("/{id}/versions")
    public List<DiagramVersionResponse> versions(@PathVariable Long id, Authentication authentication) {
        return diagramService.listVersions(id, authentication.getName());
    }

    @PostMapping("/{id}/versions/{version}/restore")
    public DiagramResponse restoreVersion(@PathVariable Long id, @PathVariable Long version,
                                          Authentication authentication) {
        return diagramService.restoreVersion(id, version, authentication.getName());
    }

    // GET /api/diagrams — list the current user's saved diagrams (summary only)
    @GetMapping
    public List<DiagramSummary> list(Authentication authentication) {
        return diagramService.listForUser(authentication.getName());
    }

    // GET /api/diagrams/{id} — full diagram, including nodes/edges
    @GetMapping("/{id}")
    public DiagramResponse get(@PathVariable Long id, Authentication authentication) {
        return diagramService.get(id, authentication.getName());
    }

    // POST /api/diagrams — create a new diagram
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DiagramResponse create(@Valid @RequestBody DiagramRequest request, Authentication authentication) {
        return diagramService.create(request, authentication.getName());
    }

    // PUT /api/diagrams/{id} — overwrite an existing diagram's contents
    @PutMapping("/{id}")
    public DiagramResponse update(
            @PathVariable Long id,
            @Valid @RequestBody DiagramRequest request,
            Authentication authentication
    ) {
        return diagramService.update(id, request, authentication.getName());
    }

    @PatchMapping("/{id}/name")
public DiagramSummary rename(@PathVariable Long id, @Valid @RequestBody RenameRequest request, Authentication authentication) {
    return diagramService.rename(id, request.getName(), authentication.getName());
}

    // DELETE /api/diagrams/{id}
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication authentication) {
        diagramService.delete(id, authentication.getName());
    }
}

