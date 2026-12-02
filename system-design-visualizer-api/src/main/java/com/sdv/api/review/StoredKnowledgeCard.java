package com.sdv.api.review;

import java.util.List;

public record StoredKnowledgeCard(
        String cardId,
        String title,
        String topic,
        List<String> appliesTo,
        String severityHint,
        String status,
        String body,
        String contentHash,
        String embeddingJson,
        Integer embeddingDimensions
) {}
