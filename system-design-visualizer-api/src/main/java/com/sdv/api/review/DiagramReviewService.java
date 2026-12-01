package com.sdv.api.review;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sdv.api.diagram.Diagram;
import com.sdv.api.diagram.DiagramService;
import com.sdv.api.groq.GroqClient;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class DiagramReviewService {

    private static final String SYSTEM_PROMPT = """
        You are a system design reviewer. You will be given a list of
        components and connections from a system design diagram. Respond
        with ONLY valid JSON, no other text, in exactly this shape:
        {"missing": [...], "bottlenecks": [...], "alternative": "..."}
        If nothing is missing or no bottleneck exists, return an empty
        array for that field. Be specific and concise, each item under
        15 words.
        """;

    private final DiagramService diagramService;
    private final GroqClient groqClient;
    private final ObjectMapper objectMapper;

    public DiagramReviewService(DiagramService diagramService, GroqClient groqClient, ObjectMapper objectMapper) {
        this.diagramService = diagramService;
        this.groqClient = groqClient;
        this.objectMapper = objectMapper;
    }

    public ReviewResponse review(Long diagramId, String username) {
        Diagram diagram = diagramService.getOwnedEntity(diagramId, username);
        String description = buildDescription(diagram);
        String rawJson = groqClient.chat(SYSTEM_PROMPT, description);

        try {
            String cleaned = rawJson.trim()
                    .replaceFirst("^```(?:json)?\\s*", "")
                    .replaceFirst("\\s*```$", "");
            return objectMapper.readValue(cleaned, ReviewResponse.class);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "The diagram review service returned an unreadable response. Please try again.");
        }
    }

    // Turns the stored nodes/edges JSON into plain English the model can read.
    private String buildDescription(Diagram diagram) {
        try {
            JsonNode nodes = objectMapper.readTree(diagram.getNodesJson());
            JsonNode edges = objectMapper.readTree(diagram.getEdgesJson());

            Map<String, String> labelById = new HashMap<>();
            List<String> componentNames = new ArrayList<>();
            for (JsonNode node : nodes) {
                String id = node.get("id").asText();
                String label = node.at("/data/label").asText(id);
                String type = node.at("/data/componentType").asText("unknown");
                labelById.put(id, label);
                componentNames.add(label + " [" + type + "]");
            }

            List<String> connections = new ArrayList<>();
            for (JsonNode edge : edges) {
                String source = labelById.getOrDefault(edge.get("source").asText(), "?");
                String target = labelById.getOrDefault(edge.get("target").asText(), "?");
                connections.add(source + " -> " + target);
            }

            return "Components: " + String.join(", ", componentNames) + ".\n"
                 + "Connections: " + String.join(", ", connections) + ".";
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "The diagram couldn't be prepared for review. Please try again.");
        }
    }
}
