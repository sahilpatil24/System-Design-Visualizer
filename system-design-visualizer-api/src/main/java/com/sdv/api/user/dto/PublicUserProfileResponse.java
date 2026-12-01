package com.sdv.api.user.dto;

import com.sdv.api.diagram.dto.DiagramSummary;

import java.time.Instant;
import java.util.List;

public record PublicUserProfileResponse(
        String username,
        Instant createdAt,
        List<DiagramSummary> publicDiagrams
) {
}
