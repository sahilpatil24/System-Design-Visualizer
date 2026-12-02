package com.sdv.api.review;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Comparator;
import java.util.HexFormat;

@Service
public class KnowledgeCatalogService {
    private final KnowledgeRepository repository;
    private final boolean approvedOnly;
    private final String model;
    private final String promptVersion;

    public KnowledgeCatalogService(
            KnowledgeRepository repository,
            @Value("${knowledge.only-approved:false}") boolean approvedOnly,
            @Value("${review.model:openai/gpt-oss-120b}") String model,
            @Value("${review.prompt-version:1}") String promptVersion
    ) {
        this.repository = repository;
        this.approvedOnly = approvedOnly;
        this.model = model;
        this.promptVersion = promptVersion;
    }

    public boolean isApprovedOnly() { return approvedOnly; }
    public String model() { return model; }

    public String knowledgeVersion() {
        String cardHashes = repository.findAll(approvedOnly).stream()
                .sorted(Comparator.comparing(StoredKnowledgeCard::cardId))
                .map(card -> card.cardId() + ":" + card.contentHash())
                .reduce((left, right) -> left + "\n" + right)
                .orElse("");
        return hash(cardHashes + "\nmodel:" + model + "\nprompt:" + promptVersion);
    }

    public KnowledgeCardResponse getPubliclySearchableCard(String cardId) {
        StoredKnowledgeCard card = repository.findById(cardId)
                .filter(found -> !approvedOnly || "approved".equals(found.status()))
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "That reference card isn't available."));
        return new KnowledgeCardResponse(card.cardId(), card.title(), card.topic(), card.body());
    }

    private String hash(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("SHA-256 is unavailable.", exception);
        }
    }
}
