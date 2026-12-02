---
id: diagram-connectivity-01
title: Diagram completeness and disconnected components
topic: system-design
applies_to: [general]
severity_hint: low
status: draft
---
## Summary
A system diagram is a model of selected components and relationships, not a complete implementation specification. Unconnected nodes and disconnected groups may indicate an unfinished design, an omitted boundary, or intentionally separate flows.

## When it applies
Connectivity checks are useful when reviewing request paths, asynchronous flows, and dependencies. A diagram can contain several valid independent paths, so graph shape alone does not prove an error.

## Guidance
Label the purpose of each component and the direction of data or control flow. Mark external systems and trust boundaries. Connect queues to producers and consumers, and distinguish synchronous calls from events. Treat disconnected nodes as questions for the designer rather than automatic defects; explain what path is absent and ask whether the separation is intentional.

## Trade-offs
More detail helps reviewers reason about failure and data flow but can make diagrams harder to read. Abstraction keeps a diagram focused while hiding implementation details.

## When not to apply
Do not assume every node must be on one connected path. Separate deployment, control-plane, batch, or analytics diagrams may intentionally use disconnected groups.

## References
Fundamentals of Software Architecture; C4 Model documentation.
