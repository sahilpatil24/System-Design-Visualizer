package com.sdv.api.diagram;

import jakarta.persistence.*;
import java.time.Instant;

// One saved diagram. Rather than modeling nodes/edges as their own
// database tables (which would be a lot of extra complexity — every node's
// position, every edge's label, etc. as separate rows), we store them
// exactly like the frontend already represents them: as JSON text. The
// frontend sends the whole nodes/edges array as JSON when saving, and we
// hand it right back unchanged when loading. This keeps the backend simple
// and in sync with whatever shape react-flow expects on the frontend.
@Entity
@Table(name = "diagram")
public class Diagram {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    // The id of the User who owns this diagram. Kept as a plain Long
    // rather than a full @ManyToOne relationship to User — simpler to
    // reason about while you're still learning JPA, at the cost of not
    // getting automatic joins. DiagramRepository queries by this field.
    @Column(nullable = false)
    private Long ownerId;

    // @Lob marks these as "large object" columns — Postgres will store
    // them as TEXT rather than a small fixed-size VARCHAR, since a
    // diagram's JSON can get long as it grows.
    // @Lob
    // @Column(nullable = false)
    // private String nodesJson;

    // @Lob
    // @Column(nullable = false)
    // private String edgesJson;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String nodesJson;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String edgesJson;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    // add this field, alongside the existing ones:

    // Null = sharing has never been turned on for this diagram. Once the
    // owner generates a code, this holds it — a short, random, unique string
    // someone types in to request access. It's intentionally NOT the same
    // thing as "who currently has access" — that's DiagramCollaborator's job.
    @Column(unique = true)
    private String shareCode;

    public String getShareCode() { return shareCode; }
    public void setShareCode(String shareCode) { this.shareCode = shareCode; }

    public Diagram() {
    }

    public Diagram(String name, Long ownerId, String nodesJson, String edgesJson) {
        this.name = name;
        this.ownerId = ownerId;
        this.nodesJson = nodesJson;
        this.edgesJson = edgesJson;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Long getOwnerId() {
        return ownerId;
    }

    public String getNodesJson() {
        return nodesJson;
    }

    public void setNodesJson(String nodesJson) {
        this.nodesJson = nodesJson;
    }

    public String getEdgesJson() {
        return edgesJson;
    }

    public void setEdgesJson(String edgesJson) {
        this.edgesJson = edgesJson;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
