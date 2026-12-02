---
id: database-indexing-01
title: Database indexing basics
topic: data-storage
applies_to: [database]
severity_hint: medium
status: draft
---
## Summary
An index is an auxiliary data structure that helps a database locate rows without scanning every row for each query. Index choice must match the operators and ordering used by real queries.

## When it applies
Indexes help selective filters, joins, and sort patterns when the table and query workload justify their storage and write cost. A query plan is more useful than assuming an index will be used.

## Guidance
Start from measured slow queries and inspect their plans. Consider composite column order, selectivity, and whether a covering index is useful. Keep indexes aligned with constraints where appropriate. Recheck after data distribution or query shape changes, and remove redundant indexes only after confirming usage and constraints.

## Trade-offs
Indexes can reduce read work but consume space and add work to inserts, updates, and deletes. Too many or poorly ordered indexes can make writes slower without improving the target query.

## When not to apply
An index may not help a tiny table, an unselective predicate, or a query that transforms a column in a way the index cannot support. Do not add indexes by intuition alone.

## References
PostgreSQL documentation, indexes and EXPLAIN; Use The Index, Luke.
