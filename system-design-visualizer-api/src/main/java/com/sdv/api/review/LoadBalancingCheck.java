package com.sdv.api.review;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class LoadBalancingCheck implements Check {
    @Override
    public List<DeterministicFinding> evaluate(DiagramGraph graph) {
        List<DeterministicFinding> findings = new ArrayList<>();
        for (GraphNode balancer : graph.nodesOfType("loadbalancer")) {
            List<String> backends = graph.outgoing(balancer.id()).stream()
                    .filter(id -> graph.nodes().get(id).componentType().equals("server")).distinct().toList();
            if (backends.size() < 2) {
                findings.add(new DeterministicFinding("LB_FEWER_THAN_TWO_BACKENDS", "medium",
                        "Load balancer has fewer than two visible server backends", append(backends, balancer.id()),
                        balancer.label() + " connects directly to " + backends.size() + " server backend(s).",
                        "Add a second independently healthy backend if this service needs to survive one server failure.",
                        List.of("load-balancing-01", "health-checks-01")));
            }
        }

        List<GraphNode> servers = graph.nodesOfType("server");
        if (servers.size() >= 2 && servers.stream().noneMatch(server -> graph.ancestors(server.id()).stream()
                .anyMatch(id -> graph.nodes().get(id).componentType().equals("loadbalancer")))) {
            findings.add(new DeterministicFinding("SERVER_POOL_WITHOUT_LOAD_BALANCER", "medium",
                    "Multiple servers have no load balancer in front", servers.stream().map(GraphNode::id).toList(),
                    "The diagram has " + servers.size() + " server nodes, and none has a load balancer among its upstream components.",
                    "Add a load balancer when clients need a single endpoint and health-aware traffic distribution.",
                    List.of("load-balancing-01")));
        }
        return findings;
    }

    private List<String> append(List<String> ids, String id) {
        List<String> result = new ArrayList<>(ids);
        result.add(id);
        return result.stream().distinct().toList();
    }
}
