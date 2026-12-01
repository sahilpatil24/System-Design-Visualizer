package com.sdv.api.diagram.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

// What the frontend sends when saving a diagram. `nodes` and `edges` are
// typed as JsonNode (Jackson's generic "any JSON value" type) rather than
// a specific Java class, because we don't actually need to understand
// their structure on the backend — we just store whatever shape react-flow
// on the frontend produced, and hand it back unchanged later.
public class DiagramRequest {

    @NotBlank(message = "Diagram name is required")
    private String name;

    @NotNull(message = "Diagram nodes are required. Send an empty list if the diagram has none.")
    private JsonNode nodes;

    @NotNull(message = "Diagram connections are required. Send an empty list if there are none.")
    private JsonNode edges;

    private Long baseVersion;

    public Long getBaseVersion() { return baseVersion; }
    public void setBaseVersion(Long baseVersion) { this.baseVersion = baseVersion; }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public JsonNode getNodes() {
        return nodes;
    }

    public void setNodes(JsonNode nodes) {
        this.nodes = nodes;
    }

    public JsonNode getEdges() {
        return edges;
    }

    public void setEdges(JsonNode edges) {
        this.edges = edges;
    }
}
