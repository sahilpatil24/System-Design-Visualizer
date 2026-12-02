package com.sdv.api.review;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sdv.api.diagram.Diagram;
import com.sdv.api.diagram.DiagramService;
import com.sdv.api.groq.GroqClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DiagramReviewServiceTest {
    private final ObjectMapper mapper = new ObjectMapper().findAndRegisterModules();
    private final DiagramService diagramService = mock(DiagramService.class);
    private final GroqClient groqClient = mock(GroqClient.class);
    private final ReviewKeyProvider reviewKeyProvider = mock(ReviewKeyProvider.class);
    private final KnowledgeCatalogService knowledgeCatalog = mock(KnowledgeCatalogService.class);
    private final KnowledgeRepository knowledgeRepository = mock(KnowledgeRepository.class);
    private final Retriever retriever = mock(Retriever.class);
    private final Diagram diagram = new Diagram("test", 1L, "[]", "[]");
    private DiagramReviewService service;

    @BeforeEach
    void setUp() throws Exception {
        when(diagramService.getOwnedEntity(7L, "owner")).thenReturn(diagram);
        when(reviewKeyProvider.contentKey(diagram)).thenReturn("content-key");
        when(knowledgeCatalog.knowledgeVersion()).thenReturn("knowledge-v1");
        when(knowledgeCatalog.model()).thenReturn("test-model");
        when(diagramService.getCurrentNodes(diagram)).thenReturn(mapper.readTree("""
                [
                  {"id":"api","data":{"label":"API","componentType":"server"}},
                  {"id":"db","data":{"label":"Database","componentType":"database"}}
                ]
                """));
        diagram.setEdgesJson("[{\"source\":\"api\",\"target\":\"db\"}]");
        when(retriever.retrieve(any())).thenReturn(List.of(new RetrievedCard(
                "database-indexing-01", "Database indexing", "Grounded reference body.", 0.1, "database"
        )));
        service = new DiagramReviewService(diagramService, groqClient, mapper, reviewKeyProvider,
                knowledgeCatalog, knowledgeRepository, retriever, List.of(), new ReviewRateLimiter(10), 8);
    }

    @Test
    void cachedReviewReturnsImmediatelyWithoutCallingRetrievalOrGroq() throws Exception {
        ReviewResponse cached = new ReviewResponse(List.of(), List.of(), "", false, null,
                "content-key", List.of(), List.of(), "Saved response", false);
        when(knowledgeRepository.findReview(7L, "content-key", "knowledge-v1"))
                .thenReturn(Optional.of(mapper.writeValueAsString(cached)));

        ReviewResponse response = service.review(7L, "owner", false);

        assertTrue(response.isCached());
        assertEquals("Saved response", response.getSummary());
        verify(retriever, never()).retrieve(any());
        verify(groqClient, never()).chat(anyString(), anyString(), anyString(), eq(1400));
    }

    @Test
    void forceSkipsCacheAndStoresFreshGroundedReview() throws Exception {
        when(groqClient.chat(anyString(), anyString(), eq("test-model"), eq(1400))).thenReturn("""
                {"summary":"Fresh review","strengths":[],"alternative":"","findings":[]}
                """);

        ReviewResponse response = service.review(7L, "owner", true);

        assertFalse(response.isCached());
        assertEquals("Fresh review", response.getSummary());
        verify(knowledgeRepository, never()).findReview(anyLong(), anyString(), anyString());
        verify(groqClient).chat(anyString(), anyString(), eq("test-model"), eq(1400));
        verify(knowledgeRepository).saveReview(eq(7L), eq("content-key"), eq("knowledge-v1"), eq("test-model"), anyString());
    }

    @Test
    void modelFindingWithUnretrievedCitationIsDropped() throws Exception {
        when(groqClient.chat(anyString(), anyString(), eq("test-model"), eq(1400))).thenReturn("""
                {"summary":"Checked","strengths":[],"alternative":"","findings":[
                  {"ruleId":"MODEL_RULE","severity":"high","title":"Unsupported","nodeIds":["api"],
                   "evidence":"Unsupported evidence","recommendation":"Unsupported advice",
                   "citations":[{"cardId":"not-retrieved"}]}
                ]}
                """);

        ReviewResponse response = service.review(7L, "owner", true);

        assertTrue(response.getFindings().isEmpty());
    }
}
