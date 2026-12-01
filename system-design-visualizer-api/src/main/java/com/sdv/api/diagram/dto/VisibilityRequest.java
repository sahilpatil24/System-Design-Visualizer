package com.sdv.api.diagram.dto;

import jakarta.validation.constraints.NotNull;

public record VisibilityRequest(@NotNull Boolean isPublic) {
}
