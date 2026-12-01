package com.sdv.api.diagram.dto;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;

public class DiagramResponse {

    private Long id;
    private String name;
    private JsonNode nodes;
    private JsonNode edges;
    private Instant createdAt;
    private Instant updatedAt;
    private Long version;
    private boolean isPublic;
    private boolean isOwner;

    public DiagramResponse(Long id, String name, JsonNode nodes, JsonNode edges, Instant createdAt,
                           Instant updatedAt, Long version, boolean isPublic, boolean isOwner) {
        this.id = id;
        this.name = name;
        this.nodes = nodes;
        this.edges = edges;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.version = version;
        this.isPublic = isPublic;
        this.isOwner = isOwner;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public JsonNode getNodes() {
        return nodes;
    }

    public JsonNode getEdges() {
        return edges;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Long getVersion() { return version; }

    public boolean getIsPublic() { return isPublic; }

    public boolean getIsOwner() { return isOwner; }
}
