---
id: sql-nosql-01
title: Relational and non-relational data stores
topic: data-storage
applies_to: [database]
severity_hint: low
status: draft
---
## Summary
Relational databases provide a schema and query model suited to structured relationships and transactions. Non-relational systems cover multiple models, including document, key-value, wide-column, and graph stores; they do not share one uniform trade-off profile.

## When it applies
The choice matters when modeling data ownership, query patterns, transaction boundaries, scale, and operational capabilities. Existing team skills and managed service constraints are part of the design.

## Guidance
Start with access patterns and consistency requirements. Model the relationships and updates that must be atomic. Compare candidate systems using the operations the product needs, including backup, indexing, migration, and reporting. Keep a clear source of truth and avoid duplicating data without a synchronization plan.

## Trade-offs
A relational model can support flexible joins and transactions but may require deliberate schema and scaling work. A specialized non-relational model can fit a specific workload while making other queries or invariants harder.

## When not to apply
Do not select a store based on the label “SQL” or “NoSQL” alone. A second database is not justified merely because an architecture diagram contains multiple storage symbols.

## References
Designing Data-Intensive Applications; PostgreSQL documentation.
