package com.sdv.api.review;

import java.util.List;

public record ReviewFinding(
        String ruleId,
        String severity,
        String title,
        List<String> nodeIds,
        String evidence,
        String recommendation,
        String source,
        List<ReviewCitation> citations
) {}
