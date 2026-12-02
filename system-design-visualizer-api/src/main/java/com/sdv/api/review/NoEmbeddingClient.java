package com.sdv.api.review;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@ConditionalOnProperty(name = "embedding.provider", havingValue = "none", matchIfMissing = true)
public class NoEmbeddingClient implements EmbeddingClient {
    @Override public float[] embedQuery(String text) { return new float[0]; }
    @Override public List<float[]> embedQueries(List<String> texts) { return texts.stream().map(ignored -> new float[0]).toList(); }
    @Override public List<float[]> embedDocuments(List<String> texts) { return List.of(); }
}
