# System Design Visualizer — Feature Roadmap & Tracker

> **Last Updated**: 2026-11-10
> **Status Legend**: 🔴 Not Started · 🟡 In Progress · 🟢 Completed · 🔵 Blocked

---

## Phase 1: Core Platform (Commits 1–30) 🟡

The foundational full-stack application is being assembled via automated daily commits.

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Monorepo structure, `.gitignore`, README | 🟢 | Commit 1 |
| 2 | Vite + React 19 + TypeScript scaffold | 🟢 | Commit 2 |
| 3 | Component catalog & domain types | 🟢 | Commit 3 |
| 4 | DiagramNode & ComponentPalette | 🟢 | Commit 4 |
| 5 | React Flow canvas & Toolbar | 🟢 | Commit 5 |
| 6 | Starter templates & TemplateGallery | 🟢 | Commit 6 |
| 7 | PNG/SVG diagram export | 🟢 | Commit 7 |
| 8 | Spring Boot + PostgreSQL + `.env.example` | 🟢 | Commit 8 (Supabase-ready) |
| 9 | User & Diagram JPA entities | 🟢 | Commit 9 |
| 10 | Spring Security & CORS | 🟢 | Commit 10 |
| 11 | JWT token service & auth filter | 🟢 | Commit 11 |
| 12 | Registration & login endpoints | 🟢 | Commit 12 |
| 13 | Diagram CRUD service (IDOR prevention) | 🟢 | Commit 13 |
| 14 | Diagram REST endpoints & templates API | 🟢 | Commit 14 |
| 15 | JWT AuthContext & AuthScreen | 🔴 | Scheduled — Day 1 @ 4 PM |
| 16 | AuthGate routing & canvas protection | 🔴 | Scheduled — Day 1 @ 4 PM |
| 17 | Diagram REST API client & DiagramBrowser | 🔴 | Scheduled — Day 1 @ 4 PM |
| 18 | URL-driven diagram routing | 🔴 | Scheduled — Day 2 @ 4 PM |
| 19 | Connection validation rules | 🔴 | Scheduled — Day 2 @ 4 PM |
| 20 | ConnectionErrorToast feedback | 🔴 | Scheduled — Day 2 @ 4 PM |
| 21 | Groq LLM review backend | 🔴 | Scheduled — Day 3 @ 4 PM |
| 22 | ReviewPanel with shimmer skeleton | 🔴 | Scheduled — Day 3 @ 4 PM |
| 23 | User profile & diagram rename API | 🔴 | Scheduled — Day 4 @ 4 PM |
| 24 | ProfilePage & username editing | 🔴 | Scheduled — Day 4 @ 4 PM |
| 25 | Share codes & collaborator model | 🔴 | Scheduled — Day 5 @ 4 PM |
| 26 | ShareModal, JoinModal, JoinPage | 🔴 | Scheduled — Day 5 @ 4 PM |
| 27 | WebSocket STOMP broker config | 🔴 | Scheduled — Day 5 @ 4 PM |
| 28 | WebSocket JWT auth interceptor | 🔴 | Scheduled — Day 6 @ 4 PM |
| 29 | Frontend STOMP client & live sync | 🔴 | Scheduled — Day 6 @ 4 PM |
| 30 | System architecture documentation | 🔴 | Scheduled — Day 6 @ 4 PM |

---

## Phase 2: New Features (Post Phase 1)

### F1. Supabase Migration 🔴
> Migrate from local PostgreSQL to Supabase managed cloud database.

- [ ] Create Supabase project and configure connection pooler
- [ ] Update `application.properties` env vars to point to Supabase
- [ ] Verify Hibernate `ddl-auto=update` creates tables on Supabase PostgreSQL
- [ ] Test all existing CRUD endpoints against Supabase
- [ ] Update `.env.example` with finalized Supabase config
- [ ] (Optional) Evaluate Supabase Auth vs keeping custom JWT auth

**Dependencies**: Phase 1 complete
**Priority**: 🔥 High — foundational for all subsequent features

---

### F2. Live Cursor Tracking 🔴
> Show real-time collaborator cursors on the shared canvas during live sessions.

- [ ] Broadcast cursor position (x, y) over existing WebSocket STOMP channel
- [ ] Create `CursorOverlay` component rendering colored cursor icons per collaborator
- [ ] Throttle cursor events (50–100ms) to avoid flooding the broker
- [ ] Display collaborator name label next to each cursor
- [ ] Assign unique cursor colors per connected user
- [ ] Handle cursor cleanup on user disconnect

**Dependencies**: Commits 25–29 (collaboration system), Supabase migration
**Priority**: 🔥 High — high visual impact for portfolio

---

### F3. Heatmap Visualization 🔴
> Overlay a heatmap on the canvas showing component interaction density or edit frequency.

- [ ] Define heatmap data model (component interaction counts / edit frequency per node)
- [ ] Track node edit/move events and persist interaction counts
- [ ] Build `HeatmapOverlay` component using canvas-based gradient rendering
- [ ] Add toggle button in Toolbar to enable/disable heatmap layer
- [ ] Choose color scale (green → yellow → red) based on interaction intensity
- [ ] (Optional) Time-windowed heatmap (last 1h, 24h, all-time)

**Dependencies**: Phase 1 complete, Supabase for persistence
**Priority**: 🟠 Medium

---

### F4. Profile Pictures (S3) 🔴
> Allow users to upload profile avatars stored in AWS S3 (or Supabase Storage).

- [ ] Evaluate storage: AWS S3 vs Supabase Storage (simpler if already on Supabase)
- [ ] Add `avatarUrl` field to User entity
- [ ] Create `POST /api/users/me/avatar` upload endpoint with file validation (size, type)
- [ ] Generate signed URLs or public bucket URLs for avatar retrieval
- [ ] Update ProfilePage with avatar upload/preview UI
- [ ] Display avatar in Toolbar, DiagramBrowser, and collaborator cursors
- [ ] Add default generated avatar (initials-based) as fallback

**Dependencies**: Supabase migration (if using Supabase Storage), Phase 1 commits 23–24
**Priority**: 🟠 Medium

---

### F5. Community & Follow System 🔴
> Build a social layer where users can follow each other and discover public profiles. No messaging.

- [ ] Create `Follow` entity (follower_id, following_id, created_at)
- [ ] Add `FollowRepository` with follower/following count queries
- [ ] Expose REST endpoints: `POST /api/users/{id}/follow`, `DELETE /api/users/{id}/unfollow`
- [ ] Expose `GET /api/users/{id}/followers`, `GET /api/users/{id}/following`
- [ ] Build public user profile page (`/user/:username`)
- [ ] Add Follow/Unfollow button on public profiles
- [ ] Show follower/following counts on ProfilePage
- [ ] Build a simple `/explore` or `/community` page listing active users
- [ ] (Future) Activity feed showing followed users' public diagram activity

**Dependencies**: Supabase migration, Profile Pictures (for avatars in lists)
**Priority**: 🟠 Medium

---

### F6. Redis Caching Layer 🔴
> Integrate Redis for session caching, rate limiting, and hot-path performance.

- [ ] Evaluate: Upstash Redis (serverless) vs self-hosted Redis
- [ ] Add `spring-boot-starter-data-redis` dependency
- [ ] Cache diagram metadata (list queries) with TTL-based invalidation
- [ ] Cache user profile lookups
- [ ] Implement rate limiting on auth endpoints (login/register) using Redis counters
- [ ] (Optional) Use Redis Pub/Sub as WebSocket broker backend (replace in-memory STOMP broker)
- [ ] Add Redis connection config to `.env.example`

**Dependencies**: Supabase migration (to avoid caching local-only data)
**Priority**: 🟡 Medium-Low — performance optimization

---

### F7. Version History (Commit-Style) 🔴
> Track diagram changes as versioned snapshots, displayed in a commit-log style timeline.

- [ ] Create `DiagramVersion` entity (diagram_id, version_num, nodes_json, edges_json, message, created_at, user_id)
- [ ] Auto-save a version snapshot on each diagram save (or explicit "Commit" action)
- [ ] Build version history sidebar/modal showing timeline of changes with timestamps
- [ ] Allow viewing any past version (read-only canvas preview)
- [ ] Allow restoring/reverting to a previous version
- [ ] Show diff summary between versions (nodes added/removed/moved)
- [ ] (Optional) Allow user-authored commit messages on save

**Dependencies**: Phase 1 complete, Supabase migration
**Priority**: 🔥 High — strong portfolio differentiator

---

### F8. Mock Interview Mode 🔴
> Timed system design interview simulation with AI-guided prompts and evaluation.

- [ ] Define mock interview flow: prompt → timer → design → AI review
- [ ] Curate 10–15 system design interview prompts (URL shortener, chat app, notification system, etc.)
- [ ] Build `MockInterviewPage` with prompt selection, countdown timer (30/45/60 min options)
- [ ] Integrate existing Groq AI review at end of timer for automated scoring
- [ ] Score dimensions: completeness, scalability, fault tolerance, trade-off awareness
- [ ] Save interview results (prompt, diagram snapshot, score, feedback) to user profile
- [ ] Build interview history page showing past attempts and scores
- [ ] (Optional) Difficulty levels (Easy / Medium / Hard)

**Dependencies**: Commits 21–22 (Groq review), Supabase migration
**Priority**: 🔥 High — killer feature for target audience

---

### F9. Public Diagram Gallery 🔴
> A browsable gallery of community-published diagrams that anyone can view and fork.

- [ ] Add `isPublic` boolean field to Diagram entity
- [ ] Create `POST /api/diagrams/{id}/publish` and `DELETE /api/diagrams/{id}/unpublish`
- [ ] Expose `GET /api/gallery` with pagination, sorting (newest, most-forked, most-viewed)
- [ ] Build `/gallery` page with card grid showing diagram thumbnails, titles, and authors
- [ ] Implement "Fork" action: clone a public diagram into the current user's account
- [ ] Add view counter tracking per public diagram
- [ ] Generate static PNG thumbnails on publish for gallery cards
- [ ] (Optional) Tags/categories for gallery filtering (e.g., "URL Shortener", "E-commerce")
- [ ] (Optional) Like/upvote system on public diagrams

**Dependencies**: Supabase migration, Profile Pictures, Community system
**Priority**: 🔥 High — community engagement & discoverability

---

## Implementation Order (Recommended)

```
Phase 1 completes (6 days, automated)
        │
        ▼
   F1. Supabase Migration          ← foundation for everything
        │
        ├──► F2. Live Cursor Tracking
        ├──► F7. Version History
        ├──► F4. Profile Pictures
        │
        ▼
   F6. Redis Caching Layer         ← performance before scale
        │
        ├──► F5. Community & Follow System
        ├──► F9. Public Diagram Gallery
        │
        ▼
   F3. Heatmap Visualization
        │
        ▼
   F8. Mock Interview Mode         ← capstone feature
```

---

## Notes

- **Tech Stack**: React 19 + Vite 8 + TypeScript | Spring Boot 3.3 + PostgreSQL | WebSocket STOMP
- **Target DB**: Supabase PostgreSQL (currently local PostgreSQL with env-var overrides ready)
- **AI Provider**: Groq (OpenAI-compatible API)
- **Repo**: https://github.com/sahilpatil24/System-Design-Visualizer
- **Automated Commits**: GitHub Actions cloud runner pushes 2–3 feature commits daily at 4:00 PM IST
