package com.sdv.api.review;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Component
public class CoreResilienceCheck implements Check {
    @Override
    public List<DeterministicFinding> evaluate(DiagramGraph graph) {
        List<DeterministicFinding> findings = new ArrayList<>();
        List<GraphNode> clients = graph.nodesOfType("client");
        List<GraphNode> stores = new ArrayList<>();
        stores.addAll(graph.nodesOfType("database"));
        stores.addAll(graph.nodesOfType("cache"));

        for (String type : List.of("gateway", "loadbalancer", "server", "queue")) {
            List<GraphNode> candidates = graph.nodesOfType(type);
            if (candidates.size() != 1 || clients.isEmpty() || stores.isEmpty()) continue;
            GraphNode candidate = candidates.get(0);
            boolean pathToStore = clients.stream().anyMatch(client -> stores.stream().anyMatch(store -> graph.hasPath(client.id(), store.id())));
            boolean pathWithoutCandidate = clients.stream().anyMatch(client -> stores.stream()
                    .anyMatch(store -> graph.hasPath(client.id(), store.id(), Set.of(candidate.id()))));
            if (pathToStore && !pathWithoutCandidate) {
                List<String> ids = new ArrayList<>();
                ids.add(candidate.id());
                clients.stream().filter(client -> graph.hasPath(client.id(), candidate.id())).map(GraphNode::id).forEach(ids::add);
                stores.stream().filter(store -> graph.hasPath(candidate.id(), store.id())).map(GraphNode::id).forEach(ids::add);
                findings.add(new DeterministicFinding("SPOF_COMPONENT", "high",
                        candidate.label() + " is a single point of failure",
                        ids.stream().distinct().toList(),
                        candidate.label() + " is the only " + type + " on every client-to-data-store path in this diagram.",
                        "Add a redundant instance and verify traffic can fail over when this component is unavailable.",
                        List.of("high-availability-01")));
            }
        }

        List<GraphNode> databases = graph.nodesOfType("database");
        if (databases.size() == 1) {
            GraphNode database = databases.get(0);
            List<String> writers = graph.nodesOfType("server").stream()
                    .filter(server -> graph.hasPath(server.id(), database.id())).map(GraphNode::id).toList();
            if (!writers.isEmpty()) {
                findings.add(new DeterministicFinding("DATABASE_NO_REPLICA", "medium",
                        "Database has no visible replica", append(writers, database.id()),
                        database.label() + " is the only database node and receives a write-capable path from "
                                + graph.nodes().get(writers.get(0)).label() + ".",
                        "If availability or read scale requires it, add a replica and document promotion and recovery behavior.",
                        List.of("database-replication-01")));
            }
        }
        return findings;
    }

    private List<String> append(List<String> values, String last) {
        List<String> result = new ArrayList<>(values);
        result.add(last);
        return result.stream().distinct().toList();
    }
}
