package com.sdv.api.groq;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.List;

// A thin wrapper around Groq's chat completions endpoint (OpenAI-compatible
// shape). Nothing here knows about diagrams — it just sends two messages
// (system + user) and hands back the model's raw text reply.
@Component
public class GroqClient {

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public GroqClient(
            @Value("${groq.api.url}") String apiUrl,
            @Value("${groq.api.key}") String apiKey,
            @Value("${groq.model}") String model
    ) {
        this.restClient = RestClient.builder().baseUrl(apiUrl).build();
        this.apiKey = apiKey;
        this.model = model;
    }

    public String chat(String systemPrompt, String userMessage) {
        return chat(systemPrompt, userMessage, model, 800);
    }

    public String chat(String systemPrompt, String userMessage, String requestedModel, int maxTokens) {
        GroqRequest request = new GroqRequest(requestedModel, List.of(
                new GroqMessage("system", systemPrompt),
                new GroqMessage("user", userMessage)
        ), maxTokens);

        // Groq's response shape matches OpenAI's:
        // { "choices": [ { "message": { "content": "..." } } ] }
        JsonNode response = restClient.post()
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + apiKey)
                .body(request)
                .retrieve()
                .body(JsonNode.class);

        return response.at("/choices/0/message/content").asText();
    }
}
