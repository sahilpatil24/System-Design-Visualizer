package com.sdv.api.review;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Cohere Embed API v2 client. Documents use search_document; queries use search_query. */
@Component
@ConditionalOnProperty(name = "embedding.provider", havingValue = "hosted-api")
public class CohereEmbeddingClient implements EmbeddingClient {
    private final RestClient restClient = RestClient.builder().baseUrl("https://api.cohere.com/v2").build();
    private final String apiKey;
    private final String model;
    private final int dimensions;

    public CohereEmbeddingClient(
            @Value("${embedding.api-key:}") String apiKey,
            @Value("${embedding.model}") String model,
            @Value("${embedding.dimensions}") int dimensions
    ) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
        this.dimensions = dimensions;
    }

    @Override
    public float[] embedQuery(String text) {
        return embed(List.of(text), "search_query").get(0);
    }

    @Override
    public List<float[]> embedQueries(List<String> texts) {
        if (texts.isEmpty()) return List.of();
        List<float[]> result = new ArrayList<>();
        for (int offset = 0; offset < texts.size(); offset += 96) {
            result.addAll(embed(texts.subList(offset, Math.min(offset + 96, texts.size())), "search_query"));
        }
        return result;
    }

    @Override
    public List<float[]> embedDocuments(List<String> texts) {
        if (texts.isEmpty()) return List.of();
        List<float[]> result = new ArrayList<>();
        for (int offset = 0; offset < texts.size(); offset += 96) {
            result.addAll(embed(texts.subList(offset, Math.min(offset + 96, texts.size())), "search_document"));
        }
        return result;
    }

    private List<float[]> embed(List<String> texts, String inputType) {
        if (apiKey.isBlank()) throw new IllegalStateException("COHERE_API_KEY is not set for the backend process.");
        Map<String, Object> payload = Map.of(
                "model", model,
                "input_type", inputType,
                "texts", texts,
                "embedding_types", List.of("float"),
                "output_dimension", dimensions,
                "truncate", "END"
        );
        try {
            JsonNode response = restClient.post()
                    .uri("/embed")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("Authorization", "Bearer " + apiKey)
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);
            JsonNode vectors = response == null ? null : response.at("/embeddings/float");
            if (vectors == null || !vectors.isArray() || vectors.size() != texts.size()) {
                throw new IllegalStateException("Cohere returned an invalid embedding response.");
            }
            List<float[]> result = new ArrayList<>(vectors.size());
            for (JsonNode vector : vectors) {
                if (!vector.isArray() || vector.size() != dimensions) {
                    throw new IllegalStateException("Cohere returned embeddings with an unexpected dimension.");
                }
                float[] values = new float[dimensions];
                for (int index = 0; index < dimensions; index++) values[index] = (float) vector.get(index).asDouble();
                result.add(values);
            }
            return result;
        } catch (RestClientResponseException exception) {
            throw new IllegalStateException("Cohere embedding request failed with HTTP " + exception.getStatusCode().value() + ".");
        }
    }
}
