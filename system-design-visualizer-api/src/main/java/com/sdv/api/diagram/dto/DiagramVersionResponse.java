package com.sdv.api.diagram.dto;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;

public record DiagramVersionResponse(
        Long version,
        Instant savedAt,
        String name,
        JsonNode nodes,
        JsonNode edges,
        boolean current
) {
}
