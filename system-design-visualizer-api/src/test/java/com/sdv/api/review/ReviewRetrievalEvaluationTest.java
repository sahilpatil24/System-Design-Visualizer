package com.sdv.api.review;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReviewRetrievalEvaluationTest {
    private static final double MINIMUM_RECALL_AT_8 = 0.70;
    private final ObjectMapper mapper = new ObjectMapper();
    private final List<Check> checks = List.of(
            new CoreResilienceCheck(), new LoadBalancingCheck(), new CachingCheck(),
            new AsyncProcessingCheck(), new ConnectivityCheck(), new CapacityMismatchCheck()
    );

    @Test
    void deterministicRulesAndRelevantCardsMeetRecallThreshold() throws Exception {
        Path root = Path.of("src/test/resources/review-eval");
        List<Path> diagrams;
        try (var paths = Files.walk(root, 2)) {
            diagrams = paths.filter(path -> path.getFileName().toString().equals("diagram.json"))
                    .sorted().toList();
        }
        assertEquals(10, diagrams.size(), "Keep ten representative graph cases in the retrieval evaluation.");

        List<StoredKnowledgeCard> cards = readKnowledgeCards();
        KnowledgeRepository repository = mock(KnowledgeRepository.class);
        when(repository.findAll(false)).thenReturn(cards);
        when(repository.keywordResults(anyString(), eq(false))).thenAnswer(call -> {
            String query = call.getArgument(0, String.class).toLowerCase();
            List<String> terms = Arrays.stream(query.split("[^a-z0-9]+"))
                    .filter(term -> term.length() > 2).distinct().toList();
            return cards.stream().map(card -> Map.entry(card, overlap(terms,
                            (card.title() + " " + card.topic() + " " + card.body()).toLowerCase())))
                    .filter(entry -> entry.getValue() > 0)
                    .sorted(Map.Entry.<StoredKnowledgeCard, Integer>comparingByValue().reversed())
                    .limit(20).map(Map.Entry::getKey).toList();
        });
        EmbeddingClient embeddings = new EmbeddingClient() {
            @Override public float[] embedQuery(String text) { return new float[0]; }
            @Override public List<float[]> embedQueries(List<String> texts) { return texts.stream().map(ignored -> new float[0]).toList(); }
            @Override public List<float[]> embedDocuments(List<String> texts) { return List.of(); }
        };
        Retriever retriever = new HybridRetriever(repository, embeddings, mapper, false, 8);

        int expectedTotal = 0;
        int foundTotal = 0;
        for (Path diagramFile : diagrams) {
            String caseName = diagramFile.getParent().getFileName().toString();
            JsonNode diagramJson = mapper.readTree(Files.readString(diagramFile));
            JsonNode expected = mapper.readTree(Files.readString(diagramFile.resolveSibling("expected.json")));
            DiagramGraph graph = DiagramGraph.from(diagramJson.path("nodes"), diagramJson.path("edges"));
            List<DeterministicFinding> findings = checks.stream().flatMap(check -> check.evaluate(graph).stream()).toList();

            Set<String> expectedRules = toStringSet(expected.path("ruleIds"));
            Set<String> actualRules = findings.stream().map(DeterministicFinding::ruleId).collect(java.util.stream.Collectors.toSet());
            assertTrue(actualRules.containsAll(expectedRules), caseName + " missed expected deterministic rules: " + difference(expectedRules, actualRules));

            Map<String, List<String>> ruleCards = new HashMap<>();
            findings.forEach(finding -> ruleCards.put(finding.ruleId(), finding.cardIds()));
            List<ReviewFinding> reviewFindings = findings.stream().map(finding -> new ReviewFinding(
                    finding.ruleId(), finding.severity(), finding.title(), finding.nodeIds(),
                    finding.evidence(), finding.recommendation(), "deterministic", List.of()
            )).toList();
            List<String> typeQueries = graph.edges().stream().map(edge ->
                    DiagramGraph.displayType(graph.nodes().get(edge.source()).componentType()) + " connected to "
                            + DiagramGraph.displayType(graph.nodes().get(edge.target()).componentType())).distinct().toList();
            List<RetrievedCard> retrieved = retriever.retrieve(new RetrievalRequest(
                    graph.describe(), graph.componentTypes(), reviewFindings, ruleCards, typeQueries, 8
            ));
            Set<String> expectedCards = toStringSet(expected.path("cardIds"));
            Set<String> actualCards = retrieved.stream().map(RetrievedCard::cardId).collect(java.util.stream.Collectors.toSet());
            int caseFound = (int) expectedCards.stream().filter(actualCards::contains).count();
            expectedTotal += expectedCards.size();
            foundTotal += caseFound;
            System.out.printf("review-eval %s: recall@8=%d/%d%n", caseName, caseFound, expectedCards.size());
        }

        double recallAt8 = expectedTotal == 0 ? 1 : (double) foundTotal / expectedTotal;
        System.out.printf("review-eval overall: recall@8=%.3f (%d/%d), threshold=%.2f%n",
                recallAt8, foundTotal, expectedTotal, MINIMUM_RECALL_AT_8);
        assertTrue(recallAt8 >= MINIMUM_RECALL_AT_8, "Overall retrieval recall@8 fell below the documented threshold.");
    }

    private List<StoredKnowledgeCard> readKnowledgeCards() throws Exception {
        Resource[] resources = new PathMatchingResourcePatternResolver().getResources("classpath*:knowledge/*.md");
        KnowledgeCardParser parser = new KnowledgeCardParser();
        List<StoredKnowledgeCard> cards = new ArrayList<>();
        for (Resource resource : resources) {
            if ("README.md".equalsIgnoreCase(resource.getFilename())) continue;
            KnowledgeCard card = parser.parse(resource);
            cards.add(new StoredKnowledgeCard(card.cardId(), card.title(), card.topic(), card.appliesTo(),
                    card.severityHint(), card.status(), card.body(), card.contentHash(), null, null));
        }
        return cards;
    }

    private int overlap(List<String> terms, String text) {
        return (int) terms.stream().filter(text::contains).count();
    }

    private Set<String> toStringSet(JsonNode node) {
        if (!node.isArray()) return Set.of();
        var values = new java.util.HashSet<String>();
        node.forEach(value -> { if (value.isTextual()) values.add(value.asText()); });
        return Set.copyOf(values);
    }

    private Set<String> difference(Set<String> left, Set<String> right) {
        var result = new java.util.HashSet<>(left);
        result.removeAll(right);
        return result;
    }
}
