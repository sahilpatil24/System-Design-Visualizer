package com.sdv.api.review;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/knowledge/cards")
public class KnowledgeController {
    private final KnowledgeCatalogService knowledgeCatalog;

    public KnowledgeController(KnowledgeCatalogService knowledgeCatalog) {
        this.knowledgeCatalog = knowledgeCatalog;
    }

    @GetMapping("/{cardId}")
    public KnowledgeCardResponse getCard(@PathVariable String cardId) {
        return knowledgeCatalog.getPubliclySearchableCard(cardId);
    }
}
