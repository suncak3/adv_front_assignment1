# Evidentia — Multi-Agent Investigation Workbench

A modular React single-page application for **evidence-based reasoning and automated investigations driven by a team of LLM agents**.

The application is the frontend for the research topic *"Development of a multi-agent method based on large language models for evidence-based reasoning and automated investigations"*. An investigator opens a **case**, states a **hypothesis**, attaches **evidence** (documents, logs, testimonies, transactions, media) and launches a pipeline of five agents — **Planner → Evidence Collector → Analyst → Verifier → Reporter**. The agents break the hypothesis into sub-questions, draft **claims** linked to supporting and contradicting evidence, cross-check them, score confidence and write a conclusion with citations.

> Built for *Advanced Frontend — Assignment 1: Design and implementation of a modular frontend application architecture* and *Assignment 2: Performance profiling and optimization of a data-intensive frontend application* (see [Assignment 2](#assignment-2--performance-profiling-and-optimization)).

![Case workspace](docs/images/case-workspace.jpg)

| Dashboard & analytics | Agent pipeline, claims and citations |
| --- | --- |
| ![Dashboard](docs/images/dashboard.jpg) | ![Pipeline](docs/images/agent-pipeline-claims.jpg) |
| **Sign in** | **Agent runs** |
| ![Sign in](docs/images/login.jpg) | ![Agent runs](docs/images/agent-runs.jpg) |
| **Settings (dark theme)** | |
| ![Settings, dark theme](docs/images/settings-dark.jpg) | |

---

## Features

| Module | What it does |
| --- | --- |
| **Authentication & profile** (`features/auth`) | Sign-in, session restore from a stored token, auto sign-out on `401`, route guard, profile editing |
| **Cases** (`features/cases`) | Case list with debounced search and status filter, case creation, status changes, case overview |
| **Evidence** (`features/evidence`) | Per-case evidence registry: stance (supports / contradicts / neutral), topic, source reliability; optimistic removal with rollback |
| **Multi-agent investigation** (`features/investigation`) | Start a run with a chosen number of verification rounds, poll progress live, pipeline view, claims table with verdicts and confidence, final report, run history |
| **Dashboard & data visualisation** (`features/analytics`) | KPI tiles and charts (confidence trend, claim verdicts, evidence types, agent step durations), each chart switchable to a table |
| **Notifications** (`features/notifications`) | Server-backed inbox, header bell with unread counter, toast messages |
| **Settings** (`features/settings`) | Light / dark / system theme, notification preferences, mock API latency and failure rate, demo data reset |
| **Evidence explorer** (`features/explorer`) | Organisation-wide archive of 2k / 5k / 10k evidence items: full-text search, filters, sorting, flags, details panel and lazy-loaded charts in a virtualised data grid (Assignment 2) |

Cross-feature behaviour (for example *"agents finished → notification + case refresh"* or *"evidence changed → mark the last run as outdated"*) is wired in one place, [`src/app/listeners.ts`](src/app/listeners.ts). The features themselves never import each other.

## Tech stack

- **React 19** + **TypeScript** (strict) + **Vite 6**
- **Redux Toolkit 2** — slices, `createAsyncThunk`, entity adapters, memoised selectors, listener middleware
- **React Router 7** — lazy-loaded routes, auth guard
- **Recharts** — charts
- **Vitest** + **Testing Library** — unit and integration tests
- **ESLint 9** with import-boundary rules that enforce the architecture
- In-browser **mock REST backend**, so no server is needed (it can be swapped for a real REST API)

## Getting started

**Requirements:** Node.js ≥ 20 and npm ≥ 10.

```bash
git clone https://github.com/suncak3/adv_front_assignment1.git
cd adv_front_assignment1
npm install
npm run dev
```

Open http://localhost:5173 and sign in with a demo account:

| Email | Password |
| --- | --- |
| `investigator@evidentia.dev` | `demo1234` |
| `analyst@evidentia.dev` | `demo1234` |

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run all tests once (`npm run test:watch` for watch mode) |
| `npm run lint` | ESLint, including the architectural import rules |
| `npm run typecheck` | TypeScript only |
| `npm run build:profile` | Production build with React profiling enabled (`dist-profile/`), used by the benchmark |
| `npm run build:analyze` | Production build plus a bundle treemap in `perf/reports/bundle-treemap.html` |
| `npm run perf:bench` / `npm run perf:lighthouse` | Performance benchmark / Lighthouse audit, see [`perf/README.md`](perf/README.md) |

### Configuration

Copy `.env.example` to `.env` to change the API mode:

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_API_MODE` | `mock` | `mock` = in-browser mock backend; `rest` = real REST API |
| `VITE_API_URL` | `/api` | Base URL of the REST API when `VITE_API_MODE=rest` |

### Demo script (≈ 5 minutes)

1. Sign in → the **Dashboard** shows KPIs and charts. Use *Chart / Table* to switch views and *7 / 30 / 90 days* to change the range.
2. **Cases** → search "phishing", filter by status, create a new case.
3. Open **Expense report manipulation** → click **▶ Run agents** and watch the five agents work. When the run ends, a toast appears and the bell counter goes up.
4. Click a citation such as `[e_18]` in the claims table → the evidence panel scrolls to that item and highlights it.
5. **+ Attach** new evidence → a warning says the conclusion is outdated (cross-feature communication).
6. Open **Insider trading allegation** (no evidence) → run the agents → the collector fails and the error state is shown.
7. **Settings** → set *Simulated failure rate* to 50% → move around the app to see error states and *Retry*. Toggle the dark theme.

## Architecture

![Architecture](docs/images/architecture.svg)

Editable source: [`docs/diagrams/architecture.drawio`](docs/diagrams/architecture.drawio). Open it at https://app.diagrams.net (*File → Open from → Device*) or with the draw.io extension for VS Code, then export to SVG/PNG.

The code is split into **layers**. Each layer may depend only on the layers below it:

```
app/        composition root: services (DI), store, listeners, router, layout
pages/      compose features into screens — no business logic
features/   independent vertical slices (auth, cases, evidence, investigation, analytics, notifications, settings)
shared/     UI kit, generic hooks, API contracts, helpers — knows nothing about features
core/       infrastructure: HTTP transport, DI container, storage, mock backend
```

Inside a feature, the **Container / Presenter** pattern separates concerns:

```
features/<name>/
  api/         data access — the only code that knows endpoints (depends on the HttpClient interface)
  model/       business logic — Redux slice, async thunks, selectors
  ui/          presentational components — props in, callbacks out, no store access
  containers/  connect the model to the UI
  hooks/       feature-specific hooks (e.g. useRunPolling)
  index.ts     public API — the only entry point other layers may import
```

These rules are **enforced by ESLint** (`no-restricted-imports` in [`eslint.config.js`](eslint.config.js)). A deep import such as `@/features/cases/model/casesSlice`, or any feature-to-feature import, fails the lint check.

### Starting an investigation: what happens

```mermaid
sequenceDiagram
    participant UI as InvestigationPanel (container)
    participant Store as Redux store
    participant Thunk as startRun / fetchRun thunks
    participant API as investigationApi → HttpClient
    participant L as listeners.ts
    participant N as notifications feature
    UI->>Store: dispatch(startRun({caseId, depth}))
    Store->>Thunk: run with extra = services (DI)
    Thunk->>API: POST /cases/:id/runs
    API-->>Thunk: 202 run (queued)
    Thunk-->>Store: startRun.fulfilled → upsert run
    loop every 1 s while run is active (useRunPolling)
        UI->>Store: dispatch(fetchRun(id))
        Store-->>UI: re-render pipeline step statuses
    end
    Store->>L: fetchRun.fulfilled (status: running → completed)
    L->>Store: fetchCase(caseId) — refresh last confidence
    L->>N: pushNotification + toastShown
```

More detail: [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md) (project structure) and [`docs/REPORT.md`](docs/REPORT.md) (technical report: patterns, evaluation, comparison with other architectures).

## Assignment 2 — Performance profiling and optimization

The **Evidence explorer** (`/explorer`) shows an organisation-wide archive of 2,000 / 5,000 / 10,000 evidence items. It was first written without optimisations, profiled, and then optimised step by step:

| Version | Branch / commit | Techniques |
| --- | --- | --- |
| Baseline | [`a2-baseline`](https://github.com/suncak3/adv_front_assignment1/tree/a2-baseline) | none: inline data processing, no memoisation, every row in the DOM, one bundle |
| S1 | `cfc26e5` | efficient data pipeline, `useMemo`, `React.memo`, `useCallback`, `useDeferredValue` |
| S2 | `2c13fce` | + `react-window` list virtualisation |
| Optimised | `main` | + route- and component-level lazy loading, vendor chunks, `/* @__PURE__ */` tree-shaking fix |

Results with 5,000 rows (medians, details in the report):

| Metric | Baseline | Optimised |
| --- | ---: | ---: |
| Worst keystroke latency (INP) in search | 1,368 ms | 16 ms |
| Sorting / selecting a row | 3,520 / 1,408 ms | 32 / 24 ms |
| Total Blocking Time while the explorer loads | 3,349 ms | 1 ms |
| DOM nodes | 174,326 | 1,092 |
| Lighthouse performance, `/explorer` / `/login` | 65 / 95 | 93 / 100 |
| JavaScript needed to start (gzip) | 257.5 KB | 136.6 KB |

- Technical report: [`docs/assignment2/REPORT.md`](docs/assignment2/REPORT.md) ([PDF](docs/assignment2/REPORT.pdf))
- Profiling screenshots: [`docs/assignment2/SCREENSHOTS.md`](docs/assignment2/SCREENSHOTS.md)
- Measurement toolkit and how to reproduce every number: [`perf/README.md`](perf/README.md); raw results in [`perf/results/`](perf/results), full comparison tables in [`perf/results/SUMMARY.md`](perf/results/SUMMARY.md)

## Testing

```bash
npm test
```

27 tests cover the agent engine scoring rules, the explorer's data pipeline (join, filters, sorting, summary) and the deterministic archive generator, out-of-order response handling in the cases slice, hierarchical DI resolution, `AsyncView` states, and **integration tests** that run the real store, services, listeners and mock API together (login, a complete multi-agent run that triggers a notification, stale marking, simulated network failure).

## About the mock backend

[`src/core/mock`](src/core/mock) contains a small REST server that runs in the browser. It has routes, validation, authentication, status codes and data persisted to `localStorage`. The agent engine ([`agentEngine.ts`](src/core/mock/agentEngine.ts)) is a **deterministic stand-in for the LLM agents**. It applies transparent scoring rules, such as source reliability weighting and a corroboration cap for single-source claims, so the interface can be developed and demonstrated without an LLM provider. The response format is the same as the real multi-agent backend would return. To use a real API, set `VITE_API_MODE=rest`; no feature code changes.
