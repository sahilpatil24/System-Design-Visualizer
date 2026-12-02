package com.sdv.api.review;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DiagramGraphChecksTest {
    private final ObjectMapper mapper = new ObjectMapper();
    private final List<Check> checks = List.of(
            new CoreResilienceCheck(), new LoadBalancingCheck(), new CachingCheck(),
            new AsyncProcessingCheck(), new ConnectivityCheck(), new CapacityMismatchCheck()
    );

    @Test
    void emptyAndSingleNodeGraphsAreValid() {
        assertEquals(0, graph().nodes().size());
        assertEquals(1, graph(node("only", "server")).nodes().size());
    }

    @Test
    void simpleClientServerDatabaseFlagsCacheAndSinglePointsOfFailure() {
        DiagramGraph graph = graph(
                List.of(node("client", "client"), node("api", "server"), node("db", "database")),
                edge("client", "api"), edge("api", "db")
        );

        Set<String> rules = ruleIds(graph);
        assertTrue(rules.contains("SPOF_COMPONENT"));
        assertTrue(rules.contains("DATABASE_NO_REPLICA"));
        assertTrue(rules.contains("READ_PATH_WITHOUT_CACHE"));
    }

    @Test
    void classicBalancedArchitectureHasNoCacheOrLoadBalancerFinding() {
        DiagramGraph graph = graph(
                List.of(node("client", "client"), node("lb", "loadbalancer"), node("s1", "server"),
                        node("s2", "server"), node("cache", "cache"), node("db", "database")),
                edge("client", "lb"), edge("lb", "s1"), edge("lb", "s2"),
                edge("s1", "cache"), edge("s2", "cache"), edge("cache", "db")
        );

        Set<String> rules = ruleIds(graph);
        assertFalse(rules.contains("LB_FEWER_THAN_TWO_BACKENDS"));
        assertFalse(rules.contains("READ_PATH_WITHOUT_CACHE"));
        assertTrue(rules.contains("SPOF_COMPONENT")); // The single load balancer is on every client-to-store path.
    }

    @Test
    void cacheElsewhereDoesNotHideAnUncachedReadPath() {
        DiagramGraph graph = graph(
                List.of(node("api", "server"), node("cached-db", "database"), node("cache", "cache"),
                        node("direct-db", "database")),
                edge("api", "cache"), edge("cache", "cached-db"), edge("api", "direct-db")
        );

        assertTrue(ruleIds(graph).contains("READ_PATH_WITHOUT_CACHE"));
    }

    @Test
    void checksLoadBalancingFanoutCapacityAndDisconnectedGroups() {
        DiagramGraph graph = graph(
                List.of(node("gateway", "gateway"), node("api", "server"), node("s2", "server"),
                        node("a", "database"), node("b", "cache"), node("c", "queue"), node("orphan", "cdn")),
                edge("gateway", "api"), edge("api", "a"), edge("api", "b"), edge("api", "c"), edge("s2", "a")
        );

        Set<String> rules = ruleIds(graph);
        assertTrue(rules.contains("SERVER_POOL_WITHOUT_LOAD_BALANCER"));
        assertTrue(rules.contains("CAPACITY_MISMATCH"));
        assertTrue(rules.contains("ORPHAN_NODE"));
        assertTrue(rules.contains("DISCONNECTED_SUBGRAPHS"));
        assertFalse(rules.contains("FANOUT_WITHOUT_QUEUE")); // A queue is directly connected to the API node.
    }

    @Test
    void fanoutWithoutQueueIsReported() {
        DiagramGraph graph = graph(
                List.of(node("api", "server"), node("db", "database"), node("cache", "cache"), node("gateway", "gateway")),
                edge("api", "db"), edge("api", "cache"), edge("api", "gateway")
        );
        assertTrue(ruleIds(graph).contains("FANOUT_WITHOUT_QUEUE"));
    }

    private Set<String> ruleIds(DiagramGraph graph) {
        return checks.stream().flatMap(check -> check.evaluate(graph).stream())
                .map(DeterministicFinding::ruleId).collect(Collectors.toSet());
    }

    private DiagramGraph graph() { return graph(List.of(), List.of()); }

    private DiagramGraph graph(ObjectNode... nodes) { return graph(List.of(nodes), List.of()); }

    private DiagramGraph graph(List<ObjectNode> nodes, ObjectNode... edges) { return graph(nodes, List.of(edges)); }

    private DiagramGraph graph(List<ObjectNode> nodes, List<ObjectNode> edges) {
        ArrayNode nodeArray = mapper.createArrayNode();
        nodes.forEach(nodeArray::add);
        ArrayNode edgeArray = mapper.createArrayNode();
        edges.forEach(edgeArray::add);
        return DiagramGraph.from(nodeArray, edgeArray);
    }

    private ObjectNode node(String id, String type) {
        ObjectNode node = mapper.createObjectNode();
        node.put("id", id);
        ObjectNode data = node.putObject("data");
        data.put("label", id.toUpperCase());
        data.put("componentType", type);
        return node;
    }

    private ObjectNode edge(String source, String target) {
        ObjectNode edge = mapper.createObjectNode();
        edge.put("source", source);
        edge.put("target", target);
        return edge;
    }
}
