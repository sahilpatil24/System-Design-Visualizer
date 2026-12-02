package com.sdv.api.review;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@Order(1)
public class KnowledgeIngestionRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(KnowledgeIngestionRunner.class);
    private final KnowledgeRepository repository;
    private final KnowledgeCardParser parser;
    private final EmbeddingClient embeddingClient;
    private final ObjectMapper objectMapper;
    private final String provider;
    private final int dimensions;

    public KnowledgeIngestionRunner(
            KnowledgeRepository repository,
            KnowledgeCardParser parser,
            EmbeddingClient embeddingClient,
            ObjectMapper objectMapper,
            @Value("${embedding.provider:none}") String provider,
            @Value("${embedding.dimensions:1536}") int dimensions
    ) {
        this.repository = repository;
        this.parser = parser;
        this.embeddingClient = embeddingClient;
        this.objectMapper = objectMapper;
        this.provider = provider;
        this.dimensions = dimensions;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        Resource[] resources = new PathMatchingResourcePatternResolver().getResources("classpath*:knowledge/*.md");
        List<KnowledgeCard> cards = new ArrayList<>();
        for (Resource resource : resources) {
            if (resource.getFilename() != null && !"README.md".equalsIgnoreCase(resource.getFilename())) {
                cards.add(parser.parse(resource));
            }
        }
        cards.sort(java.util.Comparator.comparing(KnowledgeCard::cardId));

        Map<String, StoredKnowledgeCard> existing = new HashMap<>();
        for (StoredKnowledgeCard card : repository.findAll(false)) {
            existing.put(card.cardId(), card);
            if (card.embeddingDimensions() != null && card.embeddingDimensions() != dimensions) {
                throw new IllegalStateException("Stored knowledge embeddings use " + card.embeddingDimensions()
                        + " dimensions, but EMBEDDING_DIMENSIONS is " + dimensions
                        + ". Clear and re-ingest the knowledge embeddings before starting the backend.");
            }
        }

        List<KnowledgeCard> needingEmbeddings = cards.stream()
                .filter(card -> !"none".equalsIgnoreCase(provider))
                .filter(card -> {
                    StoredKnowledgeCard saved = existing.get(card.cardId());
                    return saved == null || !saved.contentHash().equals(card.contentHash()) || saved.embeddingJson() == null;
                }).toList();
        Map<String, String> generatedEmbeddings = new HashMap<>();
        if (!needingEmbeddings.isEmpty()) {
            try {
                List<float[]> vectors = embeddingClient.embedDocuments(needingEmbeddings.stream()
                        .map(card -> card.title() + "\nTopic: " + card.topic() + "\n" + card.body()).toList());
                for (int index = 0; index < needingEmbeddings.size(); index++) {
                    if (vectors.get(index).length != dimensions) {
                        throw new IllegalStateException("Embedding provider returned an unexpected dimension.");
                    }
                    generatedEmbeddings.put(needingEmbeddings.get(index).cardId(), objectMapper.writeValueAsString(vectors.get(index)));
                }
            } catch (Exception exception) {
                log.warn("Knowledge embeddings were unavailable; affected cards will use keyword retrieval. {}",
                        exception.getMessage());
                generatedEmbeddings.clear();
            }
        }

        for (KnowledgeCard card : cards) {
            StoredKnowledgeCard saved = existing.get(card.cardId());
            String embedding = generatedEmbeddings.get(card.cardId());
            if (saved != null && saved.contentHash().equals(card.contentHash()) && saved.embeddingJson() == null && embedding != null) {
                repository.updateEmbedding(card.cardId(), embedding, dimensions);
            } else if (saved == null || !saved.contentHash().equals(card.contentHash())
                    || !saved.status().equals(card.status()) || (saved.embeddingJson() == null && embedding != null)) {
                String retainedEmbedding = embedding;
                Integer retainedDimensions = embedding == null ? null : dimensions;
                if (saved != null && saved.contentHash().equals(card.contentHash()) && embedding == null) {
                    retainedEmbedding = saved.embeddingJson();
                    retainedDimensions = saved.embeddingDimensions();
                }
                repository.upsert(card, retainedEmbedding, retainedDimensions);
            }
        }
        repository.deleteNotIn(cards.stream().map(KnowledgeCard::cardId).toList());
        log.info("Knowledge base synchronized: {} cards, {} embeddings available.", cards.size(), generatedEmbeddings.size());
    }
}
