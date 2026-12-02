# System Design Visualizer

System Design Visualizer is a full-stack workspace for drawing, reviewing, sharing, and collaboratively editing system architecture diagrams. It combines a React Flow canvas with a Spring Boot API, PostgreSQL persistence, WebSocket collaboration, and AI-powered design feedback.

> **Project status:** Diagram authoring, accounts, search, profiles, sharing, collaboration, version history, and Groq-powered reviews are implemented. Retrieval-augmented generation (RAG) is planned and documented below; it is not part of the current runtime yet.

## Contents

- [Highlights](#highlights)
- [Architecture](#architecture)
- [Current AI review](#current-ai-review)
- [Planned RAG review](#planned-rag-review)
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
- Request an AI review that highlights missing components, bottlenecks, and an alternative design. The backend sends the diagram description to Groq and returns a structured response.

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
        Review[Diagram review service]
        REST --> Auth
        REST --> Review
    end

    DB[(PostgreSQL)]
    Groq[Groq chat completions API]
    Browser -->|REST with JWT| REST
    Browser <-->|STOMP over WebSocket| WS
    REST <--> DB
    WS <--> DB
    Review -->|Server-to-server request| Groq
```

The browser owns the interactive editing experience. The API owns authentication, authorization, persistence, and AI-provider calls. The Groq key stays on the backend; it is never sent to the frontend.

## Current AI review

The implemented review endpoint describes the saved diagram’s components and connections, asks the configured Groq model for a structured review, and returns the result to the review panel.

```mermaid
sequenceDiagram
    actor User
    participant UI as React UI
    participant API as Spring Boot API
    participant DB as PostgreSQL
    participant G as Groq
    User->>UI: Request a diagram review
    UI->>API: POST /api/diagrams/{id}/review (JWT)
    API->>DB: Load owned diagram
    DB-->>API: Nodes and edges
    API->>G: Diagram description and review instructions
    G-->>API: Structured review response
    API-->>UI: Missing items, bottlenecks, alternative
    UI-->>User: Display review panel
```

## Planned RAG review

RAG (retrieval-augmented generation) is the next planned improvement to diagram review. It will retrieve relevant, curated system-design guidance before asking the existing Groq model to produce feedback. This is **future architecture**, not a feature available in the application today. Embedding provider/model settings and the database migration approach still need to be finalized before implementation.

```mermaid
flowchart LR
    Diagram[Saved diagram and deterministic checks]
    Embed[Create query embedding<br/>planned provider and model]
    Retrieve[Retrieve relevant knowledge cards]
    Vectors[(PostgreSQL with pgvector<br/>planned knowledge and vectors)]
    Prompt[Build grounded review prompt]
    LLM[Existing Groq chat model]
    Check[Validate response and source references]
    Cache[(Cache by diagram version and model)]
    Result[Review with actionable guidance]

    Diagram --> Embed --> Retrieve
    Vectors --> Retrieve
    Retrieve --> Prompt --> LLM --> Check --> Cache --> Result
```

The intended implementation sequence is to curate and source the knowledge cards, choose an embedding model and dimensions, prepare a versioned schema migration, implement retrieval, ground the Groq prompt in retrieved evidence, validate the output, and evaluate review quality. Database schema or extension changes will be handled explicitly as part of that implementation.

## Technology

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, React Flow |
| Collaboration | STOMP.js, Spring WebSocket message broker |
| Backend | Java 17, Spring Boot, Spring Security, Spring Data JPA |
| Persistence | PostgreSQL |
| Authentication | JWT and BCrypt password hashing |
| Current AI review | Groq chat completions API |
| Planned RAG retrieval | PostgreSQL with pgvector and an embedding model (not implemented) |

## Run locally

### Prerequisites

- Java 17 and Maven
- Node.js `^20.19.0` or `>=22.12.0` and npm (required by the locked Vite version)
- A PostgreSQL database configured for the API
- A Groq API key for the current AI review feature

### 1. Configure the backend

Set the local database connection and a development JWT secret in the ignored `system-design-visualizer-api/src/main/resources/application-local.properties` file. The local profile disables Hibernate schema updates (`ddl-auto=none`), so use a database whose schema is already prepared for this application.

Set `GROQ_API_KEY` in the backend process environment. Do not put API keys in source control or frontend environment variables.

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
| `GROQ_API_KEY` | Backend | Key for server-side diagram review requests |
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
| `POST` | `/api/diagrams/{id}/review` | Request an AI review using Groq |
| `POST`, `DELETE` | `/api/diagrams/{id}/share` | Enable or revoke share-code collaboration |
| `POST` | `/api/diagrams/join` | Join a shared diagram with a code |
| `PATCH` | `/api/diagrams/{id}/visibility` | Change a diagram’s public/private visibility |
| `GET` | `/api/diagrams/{id}/versions` | List saved versions |
| `POST` | `/api/diagrams/{id}/versions/{version}/restore` | Restore a saved version |
| `GET` | `/api/public/diagrams?q=...` | Search public diagrams |
| `GET` | `/api/public/diagrams/{id}` | Read a public diagram without editing |
| `WS` | `/ws` | Connect to collaboration over STOMP; send to `/app/diagram/{id}/change` and subscribe to `/topic/diagram/{id}` |

The backend returns structured, human-readable API errors. HTTP status codes remain part of the response for clients, while the accompanying message explains the issue in plain language.

## Repository layout

```text
final/
├── system-design-visualizer-frontend/   React application and diagram canvas
└── system-design-visualizer-api/        Spring Boot REST and WebSocket API
```

See the [frontend README](system-design-visualizer-frontend/README.md) and [backend README](system-design-visualizer-api/README.md) for module-specific details.
