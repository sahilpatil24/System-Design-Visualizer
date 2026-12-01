package com.sdv.api.diagram.dto;

import java.time.Instant;
import java.util.List;

// Used for the "list all my diagrams" endpoint. Deliberately leaves out
// nodes/edges — if you have 20 saved diagrams, the list view shouldn't
// have to download the full contents of all 20 just to show their names.
public class DiagramSummary {

    private Long id;
    private String name;
    private Instant updatedAt;
    private boolean shared;
    private boolean isPublic;
    private boolean isOwner;
    private List<DiagramPreviewNode> previewNodes;
    private List<DiagramPreviewEdge> previewEdges;

    public DiagramSummary(Long id, String name, Instant updatedAt) {
        this(id, name, updatedAt, false);
    }

    public DiagramSummary(Long id, String name, Instant updatedAt, boolean shared) {
        this(id, name, updatedAt, shared, false, !shared, List.of(), List.of());
    }

    public DiagramSummary(Long id, String name, Instant updatedAt, boolean shared, boolean isPublic,
                          boolean isOwner, List<DiagramPreviewNode> previewNodes,
                          List<DiagramPreviewEdge> previewEdges) {
        this.id = id;
        this.name = name;
        this.updatedAt = updatedAt;
        this.shared = shared;
        this.isPublic = isPublic;
        this.isOwner = isOwner;
        this.previewNodes = previewNodes;
        this.previewEdges = previewEdges;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public boolean isShared() { return shared; }

    public boolean getIsPublic() { return isPublic; }

    public boolean getIsOwner() { return isOwner; }

    public List<DiagramPreviewNode> getPreviewNodes() { return previewNodes; }

    public List<DiagramPreviewEdge> getPreviewEdges() { return previewEdges; }
}
