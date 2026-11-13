# System Design Visualizer — frontend

A React + TypeScript canvas app for building system design diagrams,
backed by the Spring Boot API in `../system-design-visualizer-api`.

## Setup

Requires [Node.js](https://nodejs.org/) 18+.

```bash
npm install
npm run dev
```

Open the printed `localhost` URL. Make sure the backend is running first
(see the backend README) — the frontend talks to it via
`src/api/client.ts`, pointed at `http://localhost:8080` in development.

```bash
npm run build     # type-checks and produces a production build in dist/
npm run preview   # serves the production build locally
```

## Folder structure

```
src/
├── main.tsx                      entry point
├── App.tsx                       owns top-level state, routing, wires everything together
├── index.css                     minimal global styles
│
├── components/
│   ├── ComponentPalette.tsx      left sidebar, draggable components
│   ├── DiagramNode.tsx           how one node renders on the canvas
│   ├── Toolbar.tsx               top bar: new / templates / diagrams / save / export / review
│   ├── TemplateGallery.tsx       starter-template picker
│   ├── DiagramBrowser.tsx        "My diagrams" list — open, rename, delete
│   ├── AuthScreen.tsx            login / register screen
│   ├── ProfilePage.tsx           account page: edit username, list of your diagrams
│   ├── ReviewPanel.tsx           AI review results, slide-in side panel
│   └── ConnectionErrorToast.tsx  toast shown when an invalid connection is attempted
│
├── data/
│   ├── componentTypes.ts         catalog: icon, color, capacity per component type
│   ├── templates.ts              built-in starter diagrams
│   └── connectionRules.ts        which component types may connect to which
│
├── api/
│   ├── client.ts                 shared fetch wrapper (base URL, auth header, error handling)
│   ├── diagrams.ts                diagram CRUD + AI review calls
│   └── user.ts                   profile fetch/update calls
│
├── context/
│   └── AuthContext.tsx           holds the logged-in user's token; login/register/logout
│
└── utils/
    └── export.ts                 PNG/SVG export of the canvas
```

## How it fits together

- **State lives in `App.tsx`.** Nodes, edges, the diagram's name, which
  panel is open — all `useState` there. Other components receive pieces
  of it as props and call functions passed down when something happens.
- **Routing.** `react-router-dom` gives each diagram its own URL
  (`/diagram/:id`). Loading a diagram is URL-driven: navigating to that
  URL (by clicking a diagram anywhere in the app, or a page refresh)
  triggers a `useEffect` that fetches and loads it — the URL and the
  loaded diagram are always kept in sync.
- **Connection validation.** `data/connectionRules.ts` is an allowlist of
  which component types may connect to which (e.g. a cache never
  initiates a connection). `App.tsx`'s `onConnect` checks every attempted
  connection against it before adding the edge; a rejected one shows
  `ConnectionErrorToast` instead of silently failing or silently allowing
  a nonsensical connection.
- **AI review** calls `POST /api/diagrams/{id}/review` on the backend,
  which itself calls Groq — the frontend never talks to Groq directly.

## Environment

`VITE_API_URL` — the backend's base URL, used when deployed (falls back
to `http://localhost:8080` if unset, for local dev).
