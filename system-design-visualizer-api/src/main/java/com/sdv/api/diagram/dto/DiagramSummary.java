package com.sdv.api.diagram.dto;

import java.time.Instant;

// Used for the "list all my diagrams" endpoint. Deliberately leaves out
// nodes/edges — if you have 20 saved diagrams, the list view shouldn't
// have to download the full contents of all 20 just to show their names.
public class DiagramSummary {

    private Long id;
    private String name;
    private Instant updatedAt;

    public DiagramSummary(Long id, String name, Instant updatedAt) {
        this.id = id;
        this.name = name;
        this.updatedAt = updatedAt;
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
}
