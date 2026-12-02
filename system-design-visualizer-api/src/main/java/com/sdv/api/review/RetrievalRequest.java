package com.sdv.api.review;

import java.util.List;
import java.util.Map;
import java.util.Set;

public record RetrievalRequest(
        String diagramDescription,
        Set<String> componentTypes,
        List<ReviewFinding> findings,
        Map<String, List<String>> ruleCardIds,
        List<String> typeCombinationQueries,
        int maxCards
) {}
