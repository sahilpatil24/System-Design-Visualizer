package com.sdv.api.review;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class AsyncProcessingCheck implements Check {
    @Override
    public List<DeterministicFinding> evaluate(DiagramGraph graph) {
        List<DeterministicFinding> findings = new ArrayList<>();
        for (GraphNode server : graph.nodesOfType("server")) {
            List<String> downstream = graph.outgoing(server.id());
            long services = downstream.stream().filter(id -> !graph.nodes().get(id).componentType().equals("queue")).distinct().count();
            boolean queuePresent = downstream.stream().anyMatch(id -> graph.nodes().get(id).componentType().equals("queue"));
            if (services >= 3 && !queuePresent) {
                findings.add(new DeterministicFinding("FANOUT_WITHOUT_QUEUE", "low",
                        "Fan-out may need asynchronous processing", append(downstream, server.id()),
                        server.label() + " connects directly to " + services + " downstream services without a queue on those outgoing links.",
                        "If those operations can run independently or take a long time, consider queue-based work with retries and idempotent consumers.",
                        List.of("async-processing-01", "idempotency-retries-01", "backpressure-01")));
            }
        }
        return findings;
    }

    private List<String> append(List<String> ids, String id) {
        List<String> result = new ArrayList<>(ids);
        result.add(id);
        return result.stream().distinct().toList();
    }
}
