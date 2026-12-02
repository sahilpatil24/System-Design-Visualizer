package com.sdv.api.review;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
public class CapacityMismatchCheck implements Check {
    private static final Map<String, Integer> DEFAULT_CAPACITY = Map.of(
            "cdn", 50000, "gateway", 15000, "server", 5000, "queue", 10000, "cache", 20000, "database", 8000
    );

    @Override
    public List<DeterministicFinding> evaluate(DiagramGraph graph) {
        List<DeterministicFinding> findings = new ArrayList<>();
        for (GraphNode node : graph.nodes().values()) {
            Integer targetCapacity = DEFAULT_CAPACITY.get(node.componentType());
            if (targetCapacity == null) continue;
            List<String> incoming = graph.incoming(node.id());
            long incomingCapacity = incoming.stream().map(graph.nodes()::get)
                    .map(source -> DEFAULT_CAPACITY.get(source.componentType()))
                    .filter(java.util.Objects::nonNull).mapToLong(Integer::longValue).sum();
            if (!incoming.isEmpty() && incomingCapacity > targetCapacity * 2L) {
                List<String> ids = new ArrayList<>(incoming);
                ids.add(node.id());
                findings.add(new DeterministicFinding("CAPACITY_MISMATCH", "medium",
                        "Configured component capacities may not match", ids.stream().distinct().toList(),
                        "Incoming components have a combined default capacity of about " + incomingCapacity
                                + " requests per second, while " + node.label() + " has a default capacity of about " + targetCapacity + ".",
                        "Treat these catalog values as rough placeholders; validate expected traffic and scale or partition the downstream component.",
                        List.of("capacity-planning-01", "database-indexing-01")));
            }
        }
        return findings;
    }
}
