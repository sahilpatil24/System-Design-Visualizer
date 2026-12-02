package com.sdv.api.review;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class KnowledgeCatalogServiceTest {
    @Test
    void knowledgeVersionChangesWhenCardsModelOrPromptChanges() {
        KnowledgeRepository repository = mock(KnowledgeRepository.class);
        StoredKnowledgeCard card = new StoredKnowledgeCard("cache-aside-01", "Cache aside", "caching",
                List.of("cache"), "medium", "draft", "Guidance", "hash-a", null, null);
        when(repository.findAll(false)).thenReturn(List.of(card));

        String original = new KnowledgeCatalogService(repository, false, "model-a", "prompt-1").knowledgeVersion();
        String changedModel = new KnowledgeCatalogService(repository, false, "model-b", "prompt-1").knowledgeVersion();
        String changedPrompt = new KnowledgeCatalogService(repository, false, "model-a", "prompt-2").knowledgeVersion();

        when(repository.findAll(false)).thenReturn(List.of(new StoredKnowledgeCard("cache-aside-01", "Cache aside",
                "caching", List.of("cache"), "medium", "draft", "Updated guidance", "hash-b", null, null)));
        String changedCard = new KnowledgeCatalogService(repository, false, "model-a", "prompt-1").knowledgeVersion();

        assertNotEquals(original, changedModel);
        assertNotEquals(original, changedPrompt);
        assertNotEquals(original, changedCard);
    }
}
