# System Design Visualizer

System Design Visualizer is a full-stack workspace for drawing, reviewing, sharing, and collaboratively editing system architecture diagrams. It combines a React Flow canvas with a Spring Boot API, PostgreSQL persistence, WebSocket collaboration, and AI-powered design feedback.

> **Project status:** Diagram authoring, accounts, discovery, public profiles, sharing, live collaboration, version history, and retrieval-grounded AI reviews are implemented. Review references are curated Markdown cards indexed in PostgreSQL and synthesized by the configured Groq model.

## Contents

- [Highlights](#highlights)
- [Architecture](#architecture)
- [AI review and RAG](#ai-review-and-rag)
- [Knowledge base](#knowledge-base)
- [Technology](#technology)
- [Run locally](#run-locally)
- [Configuration](#configuration)
- [API overview](#api-overview)
- [Repository layout](#repository-layout)

## Highlights

### Diagram authoring

- Build diagrams on an interactive canvas from clients, CDNs, API gateways, load balancers, servers, queues, caches, and databases.
- Connect components with live validation against the project’s connection rules; rejected connections show a readable explanation.
- Label edges, use starter templates for a URL shortener, chat application, or rate limiter, and export diagrams as PNG or SVG.
- Undo and redo canvas changes with the toolbar or keyboard shortcuts.
- See compact diagram previews on cards and in search results.

### Accounts, profiles, and discovery

- Register and sign in with JWT-based authentication.
- Edit your profile and browse another user’s public profile and public diagrams.
- Search for users and for diagrams you own or can access, as well as public diagrams.
- Receive descriptive error messages from the API and frontend instead of having to interpret HTTP status codes alone.

### Sharing and collaboration

- Keep a diagram private or make it public. Public links open a read-only view.
- Invite collaborators using a share code; access is checked by the backend for diagram operations and WebSocket messages.
- See collaborators’ live cursors, with cursor labels limited to seven characters, and an online presence bar.
- Synchronize diagram edits and edge-label changes over STOMP on WebSockets.

### History and AI feedback

- Save versioned diagram changes, browse version history, and restore an earlier saved version.
- Request a cached, evidence-backed review of the saved graph. Deterministic checks cover resilience, databases, caches, load balancing, asynchronous fan-out, connectivity, and rough capacity mismatches.
- Open citations to read the exact knowledge card used by a finding. Re-run a review explicitly when you want a fresh model response.

## Architecture

```mermaid
flowchart LR
    subgraph Browser[Browser]
        UI[React and TypeScript UI]
        Canvas[React Flow canvas]
        Search[Search, profiles, diagram cards]
        UI --> Canvas
        UI --> Search
    end

    subgraph API[Spring Boot API]
        REST[REST controllers and services]
        Auth[JWT authentication and access checks]
        WS[STOMP collaboration endpoint]
        Review[Review, graph checks, retrieval, cache]
        REST --> Auth
        REST --> Review
    end

    DB[(PostgreSQL<br/>application data, knowledge cards, review cache)]
    Embed[Cohere Embed 5 Fast]
    Groq[Groq chat completions API]
    Browser -->|REST with JWT| REST
    Browser <-->|STOMP over WebSocket| WS
    REST <--> DB
    WS <--> DB
    Review <-->|query embeddings| Embed
    Review <-->|FTS and JSONB cosine scan| DB
    Review -->|grounded synthesis| Groq
```

The browser owns the interactive editing experience. The API owns authentication, authorization, persistence, retrieval, caching, and provider calls. Both provider keys stay on the backend; they are never sent to the frontend.

## AI review and RAG

The review pipeline only reads the saved diagram after the existing owner or collaborator access check. It hashes the stored node and edge JSON and looks up a result keyed by diagram content, searchable knowledge-card content, the model, and the prompt version. A cache hit returns immediately without embedding or model calls. `?force=true` skips that lookup.

```mermaid
flowchart LR
    Saved[Saved diagram] --> Auth[Authorize owner or collaborator]
    Auth --> Key[Hash diagram content]
    Key --> Cache{Matching review cached?}
    Cache -->|Yes, unless forced| Return[Return cached review]
    Cache -->|No or forced| Graph[Build typed graph]
    Graph --> Rules[Deterministic checks]
    Rules --> Queries[Focused retrieval queries]
    Queries --> Hybrid[Hybrid search and RRF]
    Hybrid <--> PG[(PostgreSQL full-text and JSONB embeddings)]
    Hybrid --> Grounded[Grounded prompt with retrieved cards]
    Grounded --> Groq[Groq synthesis]
    Groq --> Verify[Validate citations and node IDs]
    Verify --> Save[Store successful review]
    Save --> Return
    Rules --> Fallback[Deterministic-only fallback]
    Fallback --> Return
```

### Retrieval flow

```mermaid
sequenceDiagram
    actor User
    participant UI as Review panel
    participant API as Spring Boot API
    participant DB as PostgreSQL
    participant Cohere as Cohere Embed API
    participant Groq as Groq chat API
    User->>UI: Open review panel
    UI->>API: GET /api/diagrams/{id}/review
    API->>DB: Check current content and knowledge version
    alt Cached review exists
        DB-->>API: Stored JSON
        API-->>UI: Review with cached=true
    else No cache or user runs review
        API->>DB: Load saved graph and run deterministic checks
        API->>Cohere: Embed focused queries (if key is available)
        API->>DB: Hybrid full-text and cosine retrieval
        API->>Groq: Diagram, deterministic findings, retrieved cards
        Groq-->>API: Structured JSON response
        API->>API: Verify card citations and graph node IDs
        API->>DB: Cache successful review; retain latest five per diagram
        API-->>UI: Review and citations
    end
```

### Knowledge base

There are 33 original Markdown cards in `system-design-visualizer-api/src/main/resources/knowledge/`. Each has YAML metadata, a content hash, and the sections **Summary**, **When it applies**, **Guidance**, **Trade-offs**, **When not to apply**, and **References**. All cards start as `draft`; set `KNOWLEDGE_ONLY_APPROVED=true` to restrict retrieval and citation display to approved cards.

At API startup, `KnowledgeIngestionRunner` parses the cards, embeds new or changed content, upserts rows in `knowledge_chunk`, and removes rows for files that were deleted. The process logs an embedding warning and continues if Cohere is unavailable; PostgreSQL full-text retrieval remains usable.

The configured embedding model is Cohere **Embed 5 Fast**, `embed-v5.0-fast`, at 1536 dimensions. Documents use `search_document` and review queries use `search_query`. PostgreSQL full-text search is combined with exact cosine similarity and reciprocal-rank fusion, then limited to eight cards. Deterministic checks place their associated cards at the top when those cards are searchable.

The local PostgreSQL server does not have `pgvector` installed. To keep the feature self-contained and avoid installing a database extension, embeddings are stored as JSONB and cosine similarity is calculated in the backend. This scans the small curated corpus (33 cards); it is appropriate for this initial knowledge base, but a larger corpus should move to `pgvector` and a vector index. The schema initializer creates only the two application tables and a full-text index; it does not install extensions.

If embedding calls fail or no Cohere key is available, review queries fall back to PostgreSQL full-text retrieval. If no references can be retrieved or Groq synthesis fails, the API returns deterministic findings only. Successful generated reviews are cached; deterministic-only fallbacks are not cached. The in-memory limit is ten uncached reviews per user per hour per backend process.

### Known boundaries

- The current component palette has no object-storage node, so the reviewer cannot infer when a CDN is missing for static assets.
- The canvas has no node-highlighting API; selecting a finding shows its component IDs but does not focus or highlight nodes.
- Default component capacities are rough comparison values and are called out as placeholders in the finding.

## Technology

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, React Flow |
| Collaboration | STOMP.js, Spring WebSocket message broker |
| Backend | Java 17, Spring Boot, Spring Security, Spring Data JPA |
| Persistence | PostgreSQL |
| Authentication | JWT and BCrypt password hashing |
| AI synthesis | Groq chat completions API |
| Embeddings | Cohere Embed 5 Fast (`embed-v5.0-fast`) |
| Retrieval | PostgreSQL full-text search, JSONB cosine similarity, reciprocal-rank fusion |

## Run locally

### Prerequisites

- Java 17 and Maven
- Node.js `^20.19.0` or `>=22.12.0` and npm (required by the locked Vite version)
- A PostgreSQL database configured for the API
- A Groq API key for generated review synthesis (deterministic checks still work without it)
- A Cohere API key to enable semantic retrieval (full-text retrieval still works without it)

### 1. Configure the backend

Set the local database connection and a development JWT secret in the ignored `system-design-visualizer-api/src/main/resources/application-local.properties` file. The local profile disables Hibernate schema updates (`ddl-auto=none`), so use a database whose schema is already prepared for this application.

Set `GROQ_API_KEY` and, for semantic retrieval, `COHERE_API_KEY` in the backend process environment. The Java process must inherit the variables; after setting a user-level Windows variable, open a new terminal before starting Spring Boot. Do not put API keys in source control or frontend environment variables.

From the backend directory, start Spring Boot with the local profile:

```bash
cd system-design-visualizer-api
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

The API listens on `http://localhost:8080` by default.

### 2. Start the frontend

In a second terminal:

```bash
cd system-design-visualizer-frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). The frontend defaults to the API at `http://localhost:8080`; set `VITE_API_URL` if the API is hosted elsewhere.

To create a production frontend bundle, run `npm run build` from the frontend directory. `npm run preview` serves that bundle locally.

## Configuration

| Setting | Used by | Purpose |
|---|---|---|
| `SPRING_DATASOURCE_URL` | Backend | PostgreSQL JDBC URL; defaults to `jdbc:postgresql://localhost:5432/sdv` |
| `SPRING_DATASOURCE_USERNAME` | Backend | Database username; defaults to `postgres` |
| `SPRING_DATASOURCE_PASSWORD` | Backend | Database password |
| `JWT_SECRET` | Backend | Secret used to sign JWTs |
| `GROQ_API_KEY` | Backend | Key for server-side review synthesis |
| `REVIEW_MODEL` | Backend | Groq model used for synthesis; defaults to `openai/gpt-oss-120b` |
| `COHERE_API_KEY` | Backend | Enables server-side Cohere embedding requests; missing or failed calls fall back to full-text search |
| `EMBEDDING_PROVIDER` | Backend | Defaults to `hosted-api` for Cohere; set to `none` for keyword-only retrieval |
| `EMBEDDING_MODEL` | Backend | Defaults to `embed-v5.0-fast` |
| `EMBEDDING_DIMENSIONS` | Backend | Defaults to `1536`; changing dimensions requires re-ingesting the stored embeddings |
| `KNOWLEDGE_ONLY_APPROVED` | Backend | Defaults to `false`; set to `true` to expose only approved cards to search and citations |
| `APP_ALLOWED_ORIGINS` | Backend | Comma-separated allowed browser origins; defaults to local Vite origins |
| `VITE_API_URL` | Frontend | API base URL; defaults to `http://localhost:8080` |

## API overview

Authenticated endpoints use `Authorization: Bearer <token>`. Account registration, login, starter templates, public diagram browsing, and public diagram views are available without an API JWT. WebSocket clients authenticate with a JWT during STOMP connection.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in and receive a JWT |
| `GET` | `/api/templates` | List built-in diagram templates |
| `GET`, `PATCH` | `/api/users/me`, `/api/users/me/username` | View or update your profile |
| `GET` | `/api/users/search?q=...` | Search user profiles |
| `GET` | `/api/users/{username}` | View a user’s public profile |
| `GET`, `POST` | `/api/diagrams` | List or create your diagrams |
| `GET`, `PUT`, `DELETE` | `/api/diagrams/{id}` | Read, update, or delete an accessible diagram |
| `PATCH` | `/api/diagrams/{id}/name` | Rename a diagram |
| `GET` | `/api/diagrams/{id}/review` | Read the review for the current saved content; returns `204` when no cached result exists |
| `POST` | `/api/diagrams/{id}/review` | Generate a review or return a matching cached response |
| `POST` | `/api/diagrams/{id}/review?force=true` | Skip the cache lookup and generate a fresh review |
| `GET` | `/api/knowledge/cards/{cardId}` | Read a cited card, subject to the approved-only setting |
| `POST`, `DELETE` | `/api/diagrams/{id}/share` | Enable or revoke share-code collaboration |
| `POST` | `/api/diagrams/join` | Join a shared diagram with a code |
| `PATCH` | `/api/diagrams/{id}/visibility` | Change a diagram’s public/private visibility |
| `GET` | `/api/diagrams/{id}/versions` | List saved versions |
| `POST` | `/api/diagrams/{id}/versions/{version}/restore` | Restore a saved version |
| `GET` | `/api/public/diagrams?q=...` | Search public diagrams |
| `GET` | `/api/public/diagrams/{id}` | Read a public diagram without editing |
| `WS` | `/ws` | Connect to collaboration over STOMP; send to `/app/diagram/{id}/change` and subscribe to `/topic/diagram/{id}` |

The backend returns structured, human-readable API errors. HTTP status codes remain part of the response for clients, while the accompanying message explains the issue in plain language.

## Validation

Run the backend unit and retrieval evaluation tests from `system-design-visualizer-api`:

```bash
mvn test
```

The retrieval evaluation uses ten local diagram cases and checks rule coverage plus relevant card recall in the top eight results. It reports recall@8 and fails below its documented 0.70 threshold. It does not call Cohere, Groq, or PostgreSQL.

Build the frontend from `system-design-visualizer-frontend`:

```bash
npm run build
```

## Repository layout

```text
final/
├── system-design-visualizer-frontend/   React application and diagram canvas
└── system-design-visualizer-api/        Spring Boot REST and WebSocket API
```

See the [frontend README](system-design-visualizer-frontend/README.md) and [backend README](system-design-visualizer-api/README.md) for module-specific details.
