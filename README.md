# System Design Visualizer

A drag-and-drop canvas for sketching, saving, and getting AI feedback on
system design diagrams — built as a full-stack learning project and
portfolio piece.

## What it does

- Drag system design components (client, load balancer, server, database,
  cache, queue, CDN, API gateway) onto a canvas and connect them
- Real-time validation while connecting — invalid connections (e.g. a
  cache trying to initiate a connection) are rejected with an explanation,
  not silently allowed
- Start from a built-in template (URL shortener, chat app, rate limiter)
  instead of a blank canvas
- Save diagrams to an account, browse and reopen them later, rename or
  delete them
- Export a diagram as PNG or SVG
- Get an AI-generated review of a diagram — missing components,
  bottlenecks, and an alternative approach — powered by Groq
- A profile page: edit your username, see all your diagrams in one place

## Repository layout

```
system-design-visualizer-frontend/   React + TypeScript + react-flow (see its own README)
system-design-visualizer-api/        Spring Boot + PostgreSQL (see its own README)
```

Each half of the project is documented in its own README — this file is
just the map.

## Tech stack

**Frontend:** React, TypeScript, Vite, react-flow, react-router-dom
**Backend:** Spring Boot (Java), Spring Security + JWT, PostgreSQL via JPA
**AI:** Groq (OpenAI-compatible chat completions API) for diagram review

## Running it locally

1. Start the backend first (see `system-design-visualizer-api/README.md`)
2. Start the frontend (see `system-design-visualizer-frontend/README.md`)
3. Open the frontend's local URL, register an account, and start building

## Project status

| Phase | What it covers | Status |
|---|---|---|
| 1–2 | Canvas prototype, then a real React + react-flow project | Done |
| 3 | Spring Boot backend: auth, diagram storage | Done |
| 4 | Frontend wired to the real backend | Done |
| 5 | AI diagram review (Groq), toolbar/panel polish, connection validation | Done |
| 6 | Diagram rename/delete, user profile page, client-side routing | Done |
| 7 | Real-time multi-user collaboration | In progress |
| 8+ | Full deployment, backend tests, production polish | Planned |

## Future scope

- Real-time collaboration — shareable link **and** a short join code,
  live cursors, multiple people editing one diagram at once
- Version history for a diagram (commit-style, GitHub-inspired)
- Profile picture upload/editing
- An activity heatmap on the profile page
- Mock interview mode with a timer and scoring
- Public gallery of community-submitted designs
