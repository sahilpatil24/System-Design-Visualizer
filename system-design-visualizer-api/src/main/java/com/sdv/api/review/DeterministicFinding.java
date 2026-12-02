package com.sdv.api.review;

import java.util.List;

public record DeterministicFinding(
        String ruleId,
        String severity,
        String title,
        List<String> nodeIds,
        String evidence,
        String recommendation,
        List<String> cardIds
) {}
