package com.sdv.api.review;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Component
public class CachingCheck implements Check {
    @Override
    public List<DeterministicFinding> evaluate(DiagramGraph graph) {
        List<GraphNode> servers = graph.nodesOfType("server");
        List<GraphNode> databases = graph.nodesOfType("database");
        List<String> involved = new ArrayList<>();
        Set<String> caches = graph.nodesOfType("cache").stream().map(GraphNode::id).collect(java.util.stream.Collectors.toSet());
        for (GraphNode server : servers) {
            for (GraphNode database : databases) {
                if (graph.hasPath(server.id(), database.id(), caches)) {
                    involved.add(server.id());
                    involved.add(database.id());
                }
            }
        }
        if (involved.isEmpty()) return List.of();
        GraphNode firstServer = graph.nodes().get(involved.get(0));
        GraphNode firstDatabase = graph.nodes().get(involved.get(1));
        return List.of(new DeterministicFinding("READ_PATH_WITHOUT_CACHE", "low",
                "Server-to-database path has no cache", involved.stream().distinct().toList(),
                "A path from " + firstServer.label() + " to " + firstDatabase.label() + " reaches a database without passing through a cache node.",
                "Consider cache-aside for frequently read, rebuildable data; define expiry and invalidation before adding it.",
                List.of("cache-aside-01", "cache-invalidation-01")));
    }
}
