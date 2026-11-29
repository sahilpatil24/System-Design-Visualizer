# System Design Visualizer — backend

A Spring Boot REST API: JWT-based auth, PostgreSQL storage via JPA, and an
AI diagram review endpoint backed by Groq.

## Prerequisites

- Java 17+, Maven
- PostgreSQL running locally, with a database created:
  ```
  createdb sdv
  ```
- A free Groq API key (console.groq.com), set as an environment variable
  named `GROQ_API_KEY` — **never** written directly into
  `application.properties`; only the `${GROQ_API_KEY}` placeholder goes
  there, which reads the real value from the environment at startup

## Setup

1. Install and start PostgreSQL locally, create a database named `sdv`, and
   set `SPRING_DATASOURCE_USERNAME` / `SPRING_DATASOURCE_PASSWORD` if your
   local credentials differ from the defaults in `application.properties`.
2. Make sure `GROQ_API_KEY` is set in your environment (see the project's
   Spring Boot learning guide for how to set this on Windows)
3. From this folder:
   ```bash
   mvn spring-boot:run
   ```
   Tables are created automatically on first run
   (`spring.jpa.hibernate.ddl-auto=update`).
4. Live at `http://localhost:8080`

## Folder structure

```
src/main/java/com/sdv/api/
├── SystemDesignVisualizerApiApplication.java   entry point
│
├── config/
│   └── SecurityConfig.java          security rules, CORS, allowed HTTP methods
│
├── security/
│   ├── JwtService.java              creates/validates JWT tokens
│   ├── JwtAuthenticationFilter.java runs on every request, checks the token
│   └── CustomUserDetailsService.java bridges User to Spring Security
│
├── user/
│   ├── User.java                    @Entity — one row per account
│   ├── UserRepository.java
│   ├── UserService.java             profile lookup, username updates
│   ├── UserController.java          /api/users/me endpoints
│   └── dto/
│
├── auth/
│   ├── AuthService.java             register/login logic
│   ├── AuthController.java          /api/auth/register, /api/auth/login
│   └── RegisterRequest.java, LoginRequest.java, AuthResponse.java
│
├── diagram/
│   ├── Diagram.java                 @Entity — one row per saved diagram
│   ├── DiagramRepository.java
│   ├── DiagramService.java          CRUD + ownership checks
│   ├── DiagramController.java       /api/diagrams endpoints
│   └── dto/                         request/response shapes
│
├── review/
│   └── DiagramReviewService.java    builds a diagram description, calls GroqClient, parses the response
│
├── groq/
│   ├── GroqClient.java              thin wrapper around Groq's chat completions endpoint
│   ├── GroqMessage.java, GroqRequest.java
│
└── template/
    ├── Template.java                plain data shape for a starter template
    └── TemplateController.java      GET /api/templates (public, no login needed)
```

## Endpoints

| Method | Path | Auth | What |
|---|---|:---:|---|
| POST | `/api/auth/register` | No | Create account, returns a JWT |
| POST | `/api/auth/login` | No | Log in, returns a JWT |
| GET | `/api/templates` | No | List starter templates |
| GET | `/api/users/me` | Yes | Current user's profile |
| PATCH | `/api/users/me/username` | Yes | Change username (invalidates current token — re-login required) |
| GET | `/api/diagrams` | Yes | List your saved diagrams |
| GET / POST / PUT / DELETE | `/api/diagrams/{id}` | Yes | Read / create / update / delete a diagram |
| PATCH | `/api/diagrams/{id}/name` | Yes | Rename a diagram |
| POST | `/api/diagrams/{id}/review` | Yes | AI review of a diagram (via Groq) |

All authenticated endpoints need `Authorization: Bearer <token>`.

## Notable design decisions

- **JWT is stateless** — no server-side session, so the app can scale
  horizontally without a shared session store.
- **CORS allows explicit origins and methods only** — both the allowed
  origin list and the allowed HTTP method list (`GET, POST, PUT, PATCH,
  DELETE, OPTIONS`) had to be extended by hand as new endpoints were
  added; a request using a method not on that list is silently blocked by
  the browser before it reaches any controller.
- **Ownership checks are centralized** — every diagram read/write goes
  through one method that confirms the requesting user actually owns (or,
  once collaboration lands, has been granted access to) that diagram.
- **AI review never runs on the frontend** — the Groq API key lives only
  on the backend; the frontend calls our own `/review` endpoint, which
  calls Groq server-to-server.

## In progress

Real-time collaboration (see the project roadmap) — a diagram sharing
model (owner + collaborators, joinable via a short code) is being added
as the first step, ahead of the WebSocket/live-sync layer.
