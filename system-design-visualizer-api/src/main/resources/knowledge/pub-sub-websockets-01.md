---
id: pub-sub-websockets-01
title: Pub/sub and WebSocket scale-out
topic: real-time-systems
applies_to: [server, queue]
severity_hint: medium
status: draft
---
## Summary
Publish/subscribe lets producers publish events to a topic and lets interested consumers receive them without direct producer-to-consumer calls. WebSockets provide a long-lived, bidirectional connection between a client and server.

## When it applies
These patterns suit live collaboration, presence, notifications, and event fan-out. A single in-memory broker may be adequate for one server, while multiple server instances need a shared message distribution strategy.

## Guidance
Authenticate the connection and authorize each topic subscription and message. Define event schemas, ordering expectations, reconnect behavior, heartbeat, and stale-presence expiry. Avoid treating transient cursor movement like durable diagram state. Use a broker or adapter when messages must reach clients connected to different instances, and keep durable changes in the database.

## Trade-offs
Long-lived connections improve interactivity but consume server resources and complicate load balancing, reconnects, and horizontal scaling. Pub/sub decouples senders but makes delivery and ordering semantics less direct.

## When not to apply
Polling or ordinary HTTP is simpler for infrequent updates. Do not use ephemeral WebSocket events as the sole record of important state.

## References
RFC 6455, The WebSocket Protocol; Spring Framework documentation, STOMP over WebSocket.
