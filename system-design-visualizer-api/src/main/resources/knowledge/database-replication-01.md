---
id: database-replication-01
title: Database replicas and failover
topic: data-storage
applies_to: [database, server]
severity_hint: high
status: draft
---
## Summary
Replication keeps additional database copies or nodes available for reads, recovery, or failover. A replica is not automatically a backup: replication can copy accidental updates or deletions.

## When it applies
Replicas can help when read demand, availability objectives, or recovery design justify the operational cost. The topology must distinguish a read replica from a failover candidate and from an independently retained backup.

## Guidance
Specify the authoritative writer, replication mode, lag expectations, promotion process, and how clients discover the new writer. Test recovery and failback procedures. Keep backups with retention and access controls separate from the live replication path. Make applications tolerant of replica lag when reading from replicas.

## Trade-offs
Replication can reduce read pressure or recovery time, but introduces lag, conflict, failover, and operational complexity. A promoted replica can lose recent writes depending on the replication guarantees.

## When not to apply
Do not add replicas solely because a diagram looks more complete. A small workload may be better served by one well-backed-up database until measured requirements justify a replica.

## References
PostgreSQL documentation, warm standby and streaming replication; Designing Data-Intensive Applications.
