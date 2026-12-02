package com.sdv.api.review;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class ConnectivityCheck implements Check {
    @Override
    public List<DeterministicFinding> evaluate(DiagramGraph graph) {
        List<DeterministicFinding> findings = new ArrayList<>();
        for (GraphNode node : graph.nodes().values()) {
            if (graph.incoming(node.id()).isEmpty() && graph.outgoing(node.id()).isEmpty()) {
                findings.add(new DeterministicFinding("ORPHAN_NODE", "low", node.label() + " is not connected",
                        List.of(node.id()), node.label() + " has no incoming or outgoing connection in the saved diagram.",
                        "Connect this component to the architecture or remove it if it is no longer needed.",
                        List.of("diagram-connectivity-01")));
            }
        }
        List<java.util.Set<String>> components = graph.weakComponents();
        if (components.size() > 1) {
            List<String> ids = components.stream().flatMap(java.util.Set::stream).distinct().toList();
            findings.add(new DeterministicFinding("DISCONNECTED_SUBGRAPHS", "low", "Diagram has disconnected groups",
                    ids, "The saved graph contains " + components.size() + " groups that have no path of connections between them.",
                    "Connect the groups if they are part of one request flow, or label the separate systems and their boundary.",
                    List.of("diagram-connectivity-01")));
        }
        return findings;
    }
}
