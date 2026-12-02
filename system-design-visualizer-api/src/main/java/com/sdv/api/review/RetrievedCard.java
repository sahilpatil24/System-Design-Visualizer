package com.sdv.api.review;

public record RetrievedCard(String cardId, String title, String body, double score, String matchedQuery) {}
