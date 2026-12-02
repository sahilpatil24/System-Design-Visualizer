package com.sdv.api.review;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
public class HybridRetriever implements Retriever {
    private static final Logger log = LoggerFactory.getLogger(HybridRetriever.class);
    private final KnowledgeRepository repository;
    private final EmbeddingClient embeddingClient;
    private final ObjectMapper objectMapper;
    private final boolean approvedOnly;
    private final int maxCards;

    public HybridRetriever(
            KnowledgeRepository repository,
            EmbeddingClient embeddingClient,
            ObjectMapper objectMapper,
            @Value("${knowledge.only-approved:false}") boolean approvedOnly,
            @Value("${review.max-retrieved-cards:8}") int maxCards
    ) {
        this.repository = repository;
        this.embeddingClient = embeddingClient;
        this.objectMapper = objectMapper;
        this.approvedOnly = approvedOnly;
        this.maxCards = maxCards;
    }

    @Override
    public List<RetrievedCard> retrieve(RetrievalRequest request) {
        List<String> queries = buildQueries(request);
        List<float[]> queryVectors = List.of();
        try {
            queryVectors = embeddingClient.embedQueries(queries);
        } catch (Exception exception) {
            log.warn("Query embeddings are unavailable; using PostgreSQL full-text retrieval. {}", exception.getMessage());
        }

        List<StoredKnowledgeCard> all = repository.findAll(approvedOnly);
        Map<String, StoredKnowledgeCard> allowed = new HashMap<>();
        for (StoredKnowledgeCard card : all) if (applies(card, request.componentTypes())) allowed.put(card.cardId(), card);

        Map<String, Double> scores = new HashMap<>();
        Map<String, String> matchedQueries = new HashMap<>();
        for (int queryIndex = 0; queryIndex < queries.size(); queryIndex++) {
            String query = queries.get(queryIndex);
            List<StoredKnowledgeCard> keywords = repository.keywordResults(query, approvedOnly).stream()
                    .filter(card -> applies(card, request.componentTypes())).limit(5).toList();
            addRanks(keywords, query, scores, matchedQueries);

            if (queryIndex < queryVectors.size() && queryVectors.get(queryIndex).length > 0) {
                float[] queryVector = queryVectors.get(queryIndex);
                List<StoredKnowledgeCard> semantic = all.stream()
                        .filter(card -> card.embeddingJson() != null && applies(card, request.componentTypes()))
                        .filter(card -> vectorDimensionsMatch(card, queryVector.length))
                        .sorted(Comparator.comparingDouble((StoredKnowledgeCard card) -> similarity(queryVector, vector(card)))
                                .reversed())
                        .limit(5).toList();
                addRanks(semantic, query, scores, matchedQueries);
            }
        }

        LinkedHashSet<String> orderedIds = new LinkedHashSet<>();
        for (ReviewFinding finding : request.findings()) {
            for (String cardId : request.ruleCardIds().getOrDefault(finding.ruleId(), List.of())) {
                if (allowed.containsKey(cardId)) orderedIds.add(cardId);
            }
        }
        scores.keySet().stream().sorted(Comparator.comparingDouble((String id) -> scores.getOrDefault(id, 0.0)).reversed())
                .forEach(orderedIds::add);

        List<RetrievedCard> result = new ArrayList<>();
        for (String id : orderedIds) {
            StoredKnowledgeCard card = allowed.get(id);
            if (card == null) continue;
            result.add(new RetrievedCard(id, card.title(), card.body(), scores.getOrDefault(id, 0.0), matchedQueries.getOrDefault(id, "deterministic rule reference")));
            if (result.size() >= Math.max(1, Math.min(maxCards, 8))) break;
        }
        return List.copyOf(result);
    }

    private List<String> buildQueries(RetrievalRequest request) {
        LinkedHashSet<String> queries = new LinkedHashSet<>();
        for (ReviewFinding finding : request.findings()) {
            queries.add(finding.title() + ". " + finding.evidence());
        }
        queries.addAll(request.typeCombinationQueries().stream().limit(8).toList());
        String architecture = request.componentTypes().stream().sorted().reduce((left, right) -> left + ", " + right).orElse("empty diagram");
        queries.add("System design architecture with " + architecture + ". " + request.diagramDescription());
        return queries.stream().filter(query -> !query.isBlank()).limit(16).toList();
    }

    private void addRanks(List<StoredKnowledgeCard> ranked, String query, Map<String, Double> scores, Map<String, String> matchedQueries) {
        for (int index = 0; index < ranked.size(); index++) {
            String id = ranked.get(index).cardId();
            double prior = scores.getOrDefault(id, 0.0);
            double next = prior + 1.0 / (60.0 + index + 1);
            scores.put(id, next);
            if (next > prior) matchedQueries.put(id, query);
        }
    }

    private boolean applies(StoredKnowledgeCard card, Set<String> types) {
        return card.appliesTo().contains("general") || card.appliesTo().stream().anyMatch(types::contains);
    }

    private boolean vectorDimensionsMatch(StoredKnowledgeCard card, int actual) {
        return card.embeddingDimensions() != null && card.embeddingDimensions() == actual;
    }

    private float[] vector(StoredKnowledgeCard card) {
        try {
            return objectMapper.readValue(card.embeddingJson(), float[].class);
        } catch (Exception exception) {
            return new float[0];
        }
    }

    private double similarity(float[] left, float[] right) {
        if (left.length == 0 || left.length != right.length) return -1;
        double dot = 0, leftNorm = 0, rightNorm = 0;
        for (int index = 0; index < left.length; index++) {
            dot += left[index] * right[index];
            leftNorm += left[index] * left[index];
            rightNorm += right[index] * right[index];
        }
        if (leftNorm == 0 || rightNorm == 0) return -1;
        return dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm));
    }
}
