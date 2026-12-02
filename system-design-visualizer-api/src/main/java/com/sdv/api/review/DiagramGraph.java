package com.sdv.api.review;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class DiagramGraph {
    private final Map<String, GraphNode> nodes;
    private final List<GraphEdge> edges;
    private final Map<String, List<String>> outgoing = new LinkedHashMap<>();
    private final Map<String, List<String>> incoming = new LinkedHashMap<>();

    private DiagramGraph(Map<String, GraphNode> nodes, List<GraphEdge> edges) {
        this.nodes = nodes;
        this.edges = edges;
        nodes.keySet().forEach(id -> { outgoing.put(id, new ArrayList<>()); incoming.put(id, new ArrayList<>()); });
        for (GraphEdge edge : edges) {
            if (nodes.containsKey(edge.source()) && nodes.containsKey(edge.target())) {
                outgoing.get(edge.source()).add(edge.target());
                incoming.get(edge.target()).add(edge.source());
            }
        }
    }

    public static DiagramGraph from(JsonNode nodeJson, JsonNode edgeJson) {
        if (nodeJson == null || !nodeJson.isArray() || edgeJson == null || !edgeJson.isArray()) {
            throw new IllegalArgumentException("Saved diagram nodes or connections are not valid arrays.");
        }
        Map<String, GraphNode> nodes = new LinkedHashMap<>();
        for (JsonNode node : nodeJson) {
            String id = node.path("id").asText("").trim();
            String type = node.at("/data/componentType").asText("").trim().toLowerCase(Locale.ROOT);
            if (!id.matches("[A-Za-z0-9_-]{1,80}")) throw new IllegalArgumentException("A saved diagram component has an invalid id.");
            if (!Set.of("client", "cdn", "gateway", "loadbalancer", "server", "queue", "cache", "database").contains(type)) {
                throw new IllegalArgumentException("A saved diagram component has an unsupported type.");
            }
            String rawLabel = node.at("/data/label").asText(id);
            String label = sanitize(rawLabel);
            nodes.put(id, new GraphNode(id, label.isBlank() ? id : label, type));
        }
        List<GraphEdge> edges = new ArrayList<>();
        for (JsonNode edge : edgeJson) {
            String source = edge.path("source").asText("").trim();
            String target = edge.path("target").asText("").trim();
            if (source.isBlank() || target.isBlank()) throw new IllegalArgumentException("A saved diagram connection is missing its endpoints.");
            if (!nodes.containsKey(source) || !nodes.containsKey(target)) {
                throw new IllegalArgumentException("A saved diagram connection points to a component that does not exist.");
            }
            edges.add(new GraphEdge(source, target, sanitize(edge.path("label").asText(""))));
        }
        return new DiagramGraph(nodes, edges);
    }

    public static String sanitize(String value) {
        if (value == null) return "";
        StringBuilder result = new StringBuilder();
        value.codePoints().filter(codePoint -> !Character.isISOControl(codePoint) && codePoint != '`')
                .forEach(result::appendCodePoint);
        String clean = result.toString().replace('<', ' ').replace('>', ' ').trim();
        return clean.substring(0, Math.min(clean.length(), 60));
    }

    public Map<String, GraphNode> nodes() { return Map.copyOf(nodes); }
    public List<GraphEdge> edges() { return List.copyOf(edges); }
    public List<String> outgoing(String id) { return outgoing.getOrDefault(id, List.of()); }
    public List<String> incoming(String id) { return incoming.getOrDefault(id, List.of()); }
    public Set<String> componentTypes() {
        Set<String> result = new LinkedHashSet<>();
        nodes.values().forEach(node -> result.add(node.componentType()));
        return Set.copyOf(result);
    }

    public List<GraphNode> nodesOfType(String type) {
        return nodes.values().stream().filter(node -> node.componentType().equals(type)).toList();
    }

    public static String displayType(String type) {
        return switch (type) {
            case "cdn" -> "CDN or edge cache";
            case "gateway" -> "API gateway";
            case "loadbalancer" -> "load balancer";
            default -> type;
        };
    }

    public boolean hasPath(String source, String target) { return hasPath(source, target, Set.of()); }

    public boolean hasPath(String source, String target, Set<String> excluded) {
        if (!nodes.containsKey(source) || !nodes.containsKey(target) || excluded.contains(source) || excluded.contains(target)) return false;
        Set<String> visited = new HashSet<>();
        ArrayDeque<String> queue = new ArrayDeque<>();
        queue.add(source);
        while (!queue.isEmpty()) {
            String current = queue.removeFirst();
            if (!visited.add(current)) continue;
            if (current.equals(target)) return true;
            for (String next : outgoing(current)) if (!excluded.contains(next) && !visited.contains(next)) queue.addLast(next);
        }
        return false;
    }

    public Set<String> ancestors(String id) { return walk(id, incoming); }
    public Set<String> descendants(String id) { return walk(id, outgoing); }

    private Set<String> walk(String id, Map<String, List<String>> links) {
        Set<String> visited = new LinkedHashSet<>();
        ArrayDeque<String> queue = new ArrayDeque<>(links.getOrDefault(id, List.of()));
        while (!queue.isEmpty()) {
            String current = queue.removeFirst();
            if (visited.add(current)) queue.addAll(links.getOrDefault(current, List.of()));
        }
        return Set.copyOf(visited);
    }

    public List<Set<String>> weakComponents() {
        Map<String, Set<String>> neighbors = new LinkedHashMap<>();
        nodes.keySet().forEach(id -> neighbors.put(id, new LinkedHashSet<>()));
        for (GraphEdge edge : edges) {
            if (nodes.containsKey(edge.source()) && nodes.containsKey(edge.target())) {
                neighbors.get(edge.source()).add(edge.target());
                neighbors.get(edge.target()).add(edge.source());
            }
        }
        Set<String> visited = new HashSet<>();
        List<Set<String>> components = new ArrayList<>();
        for (String id : nodes.keySet()) {
            if (visited.contains(id)) continue;
            Set<String> component = new LinkedHashSet<>();
            ArrayDeque<String> queue = new ArrayDeque<>();
            queue.add(id);
            while (!queue.isEmpty()) {
                String current = queue.removeFirst();
                if (!visited.add(current)) continue;
                component.add(current);
                queue.addAll(neighbors.get(current));
            }
            components.add(Set.copyOf(component));
        }
        return components;
    }

    public String describe() {
        String componentText = nodes.values().stream()
                .map(node -> node.id() + " | " + node.label() + " | " + displayType(node.componentType()))
                .reduce((left, right) -> left + "\n" + right).orElse("(empty)");
        String edgeText = edges.stream().filter(edge -> nodes.containsKey(edge.source()) && nodes.containsKey(edge.target()))
                .map(edge -> nodes.get(edge.source()).label() + " → " + nodes.get(edge.target()).label()
                        + (edge.label().isBlank() ? "" : " [" + edge.label() + "]"))
                .reduce((left, right) -> left + "\n" + right).orElse("(none)");
        return "Components:\n" + componentText + "\nConnections:\n" + edgeText;
    }
}
