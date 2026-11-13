package com.sdv.api.diagram;

import jakarta.persistence.*;
import java.time.Instant;

// One row per (diagram, user) pair that's been granted access via a share
// code. This is deliberately separate from Diagram's ownerId — the owner
// created the diagram; a collaborator was invited into it. Same plain-Long
// style as the rest of this codebase (no @ManyToOne relationships), so
// this stays consistent with everything you already know how to read.
@Entity
@Table(name = "diagram_collaborator")
public class DiagramCollaborator {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long diagramId;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Instant joinedAt = Instant.now();

    public DiagramCollaborator() {
    }

    public DiagramCollaborator(Long diagramId, Long userId) {
        this.diagramId = diagramId;
        this.userId = userId;
    }

    public Long getId() { return id; }
    public Long getDiagramId() { return diagramId; }
    public Long getUserId() { return userId; }
    public Instant getJoinedAt() { return joinedAt; }
}