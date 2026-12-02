---
id: search-indexes-01
title: Search indexes and inverted indexes
topic: search
applies_to: [database, server]
severity_hint: low
status: draft
---
## Summary
An inverted index maps terms to the documents or records that contain them. Full-text search engines use tokenization and ranking to find relevant text without scanning every document for each query.

## When it applies
It is useful for searching names, descriptions, and textual knowledge where users expect more than exact equality. Search requirements may include stemming, language handling, filters, ranking, and freshness.

## Guidance
Choose whether the database’s native full-text features meet the query and scale requirements before operating a separate search service. Define indexing delay and update behavior. Keep authorization filters in the retrieval query. Tune ranking against representative queries and expected results rather than assuming token overlap means relevance.

## Trade-offs
An index can make text discovery efficient but consumes storage and must be updated as source content changes. A dedicated search service adds synchronization and availability concerns.

## When not to apply
For a tiny dataset and simple exact matches, a normal database query may be enough. Do not add a search cluster before identifying search behavior the database cannot support.

## References
PostgreSQL documentation, full-text search; Elasticsearch documentation, inverted index.
