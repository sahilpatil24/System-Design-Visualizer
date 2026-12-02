package com.sdv.api.review;

import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;

@Component
public class KnowledgeCardParser {
    public KnowledgeCard parse(Resource resource) throws IOException {
        byte[] bytes;
        try (var input = resource.getInputStream()) {
            bytes = input.readAllBytes();
        }
        String source = new String(bytes, StandardCharsets.UTF_8);
        String[] pieces = source.split("(?m)^---\\s*$", 3);
        if (pieces.length < 3 || !pieces[0].isBlank()) {
            throw new IllegalArgumentException("Knowledge card must begin with YAML front matter: " + resource.getFilename());
        }
        var metadata = new java.util.HashMap<String, String>();
        for (String line : pieces[1].split("\\R")) {
            int separator = line.indexOf(':');
            if (separator > 0) metadata.put(line.substring(0, separator).trim(), line.substring(separator + 1).trim());
        }
        List<String> appliesTo = parseList(metadata.getOrDefault("applies_to", "[]"));
        String body = pieces[2].trim();
        String id = required(metadata, "id", resource);
        return new KnowledgeCard(
                id,
                required(metadata, "title", resource),
                required(metadata, "topic", resource),
                appliesTo,
                metadata.getOrDefault("severity_hint", "medium"),
                metadata.getOrDefault("status", "draft").toLowerCase(),
                body,
                HexFormat.of().formatHex(sha256(bytes))
        );
    }

    private String required(java.util.Map<String, String> metadata, String key, Resource resource) {
        String value = metadata.get(key);
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Missing '" + key + "' in " + resource.getFilename());
        return unquote(value);
    }

    private List<String> parseList(String value) {
        String trimmed = value.trim().replaceAll("^\\[|\\]$", "").trim();
        if (trimmed.isEmpty()) return List.of("general");
        List<String> items = new ArrayList<>();
        for (String item : trimmed.split(",")) {
            String clean = unquote(item.trim());
            if (!clean.isBlank()) items.add(clean);
        }
        return items.isEmpty() ? List.of("general") : List.copyOf(items);
    }

    private String unquote(String value) {
        if (value.length() >= 2 && ((value.startsWith("\"") && value.endsWith("\""))
                || (value.startsWith("'") && value.endsWith("'")))) return value.substring(1, value.length() - 1);
        return value;
    }

    private byte[] sha256(byte[] input) {
        try { return MessageDigest.getInstance("SHA-256").digest(input); }
        catch (Exception exception) { throw new IllegalStateException("SHA-256 is unavailable.", exception); }
    }
}
