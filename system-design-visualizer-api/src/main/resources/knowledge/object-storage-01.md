---
id: object-storage-01
title: Blob and object storage
topic: data-storage
applies_to: [general]
severity_hint: low
status: draft
---
## Summary
Object storage holds large unstructured objects under keys and usually exposes an API for upload, retrieval, and lifecycle management. Applications commonly store object metadata or references in a relational database while the bytes live in object storage.

## When it applies
It can fit user uploads, media, backups, exports, or other large files that do not need relational row updates. Access may be direct through signed URLs or proxied through an application service.

## Guidance
Define ownership, authorization, maximum size, content validation, retention, and deletion semantics. Use short-lived signed access where appropriate and keep bucket credentials server-side. Plan for malware scanning or content checks if untrusted files are accepted. Make database references resilient to object deletion or partial upload failure.

## Trade-offs
Object storage can scale file retention independently from application databases, but introduces another service, consistency boundary, and lifecycle to monitor. Listing and partial updates differ from relational operations.

## When not to apply
Do not use it for small structured records that need transactional joins. A file system or database blob may be sufficient for a small single-host tool, depending on durability requirements.

## References
Amazon S3 User Guide; Google Cloud Storage documentation.
