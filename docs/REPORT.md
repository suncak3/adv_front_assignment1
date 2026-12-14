# Technical Report — Modular Frontend Architecture for an LLM-Based Multi-Agent Investigation Platform

**Course:** Advanced Frontend Development · **Assignment 1:** Design and Implementation of a Modular Frontend Application Architecture\
**Project:** Evidentia — Multi-Agent Investigation Workbench (React 19, TypeScript, Redux Toolkit)\
**Repository:** https://github.com/suncak3/adv_front_assignment1

---

## 1. Introduction

The topic of the author's dissertation is *the development of a multi-agent method based on large language models (LLMs) for evidence-based reasoning and automated investigations*. In this method, a fixed team of LLM agents with separate roles checks a hypothesis against a body of evidence. Each conclusion must point to the evidence it rests on, together with a confidence estimate. Such a system needs a frontend where an investigator can manage cases and evidence, start agent runs, follow the reasoning while it happens, and check every claim against its sources.

The assignment asks for a modular, scalable and maintainable SPA architecture for a project-management or analytics application. Evidentia fits both needs: it is an **investigation-management and analytics application** whose central module is the dissertation's agent pipeline. This report covers the requirements analysis (Section 2), the architecture (Section 3), the implementation (Section 4), asynchronous state management (Section 5), and an evaluation that compares the design with alternatives (Section 6).

## 2. Functional requirements analysis

**Actors.** The *investigator* owns cases, collects evidence and starts agent runs. The *analyst* reviews conclusions and analytics. Both use the same interface; roles are stored in the user profile.

| # | Requirement | Module |
|---|---|---|
| FR1 | Sign in, restore the session after reload, sign out (also when the server rejects the token), edit profile | Authentication & profile |
| FR2 | List, search and filter cases; create a case with a **hypothesis**; change case status | Case management |
| FR3 | Attach evidence to a case with type, source, **stance** towards the hypothesis, **topic** and **reliability**; remove evidence | Evidence registry |
| FR4 | Start a multi-agent run with a chosen depth of verification; watch each agent's progress live; see claims, verdicts, confidence, citations and a final report; browse run history | Multi-agent investigation |
| FR5 | Dashboard KPIs and charts on cases, evidence, verdicts, confidence over time and agent performance, for a selectable time range | Dashboard & data visualisation |
| FR6 | Receive notifications about finished or failed runs and evidence changes; unread counter; toasts | Notifications |
| FR7 | Theme, notification preferences, developer network simulation, demo data reset | User settings |

**Non-functional requirements.** (a) Modules can be developed independently, with minimal coupling. (b) Every remote operation shows *loading*, *success* and *error* states. (c) State updates are predictable, with no stale or out-of-order responses. (d) The backend can be replaced, so the UI works against a mock API today and against the real multi-agent service later. (e) Accessible, responsive interface with light and dark themes.

The domain analysis gives five core entities: **Case** (with hypothesis), **Evidence** (stance, topic, reliability), **InvestigationRun** (with five **AgentSteps**), **Claim** (verdict, confidence, references to supporting and contradicting evidence) and **Notification**. They are defined once as REST contracts in `shared/api/contracts.ts`.

## 3. Architectural design

### 3.1 Layers

The application has five layers. Dependencies point **downwards only**:

| Layer | Responsibility |
|---|---|
| `app` — composition root | Picks the concrete implementations (DI container), creates the store, registers cross-feature listeners, routing, shell layout |
| `pages` | Arrange several features on one screen and pass callbacks between them; contain no business logic |
| `features` | Seven independent vertical slices: `auth`, `cases`, `evidence`, `investigation`, `analytics`, `notifications`, `settings` |
| `shared` | Domain-agnostic UI kit, reusable hooks, API contracts, helpers |
| `core` | Infrastructure: HTTP transport abstraction, DI container, storage, in-browser mock backend |

![System architecture](images/architecture.svg)

*Figure 1 — System architecture: layers, feature slices and backend behind the HttpClient abstraction.*

### 3.2 Inside a feature

Every feature has the same internal structure, a vertical slice of the Container/Presenter pattern with a separate data-access layer:

- **`api/`** — data access. A factory `createXApi(http: HttpClient)` maps operations to endpoints. It knows nothing about React or Redux.
- **`model/`** — business logic. The Redux slice (state shape and transitions), async thunks (workflows), and selectors (derived data).
- **`ui/`** — presentational components. Data comes in through props and user intent goes out through callbacks. No store access and no side effects.
- **`containers/`** — connect the model to the UI: they select state, dispatch actions and handle navigation.
- **`hooks/`** — feature-specific reusable logic, e.g. `useRunPolling`, `useAnalyticsSummary`.
- **`index.ts`** — the **public API**. It is the only file other layers may import.

For example, `InvestigationPanelContainer` selects the runs of a case and starts runs, but rendering is delegated to `AgentPipeline`, `ClaimsTable`, `RunHistory` and `CitationChip`. These presenters can be reused and tested in isolation.

### 3.3 Relationships between components

Features never import each other. They interact in three controlled ways:

1. **Mediator (event-driven).** Features publish actions; `app/listeners.ts` reacts and calls the *public inputs* of other features. When a run ends, the listener refreshes the case (cases), adds a notification and a toast (notifications), and respects user preferences (settings). When evidence changes, it marks the last run as outdated (investigation) and reloads the evidence count of the case (cases).
2. **Composition in pages.** `CaseWorkspacePage` places three features side by side. It passes `onCitationClick` to the investigation panel and `highlightedId` to the evidence panel, so clicking `[e_4]` in a claim highlights and scrolls to that evidence item, while neither feature knows the other exists.
3. **Shared contracts.** Features agree on data shapes through `shared/api/contracts.ts` and react to the shared `sessionCleared` action to reset their state on sign-out.

**These boundaries are enforced automatically.** ESLint `no-restricted-imports` rules forbid deep imports (`@/features/cases/model/...`), feature-to-feature imports, and imports from `shared/core` back into `features/app`. A violation fails `npm run lint` and the CI pipeline.

## 4. Implementation

### 4.1 Global state with Redux Toolkit

The store (`app/store.ts`) combines six slices. Analytics deliberately has no slice (see 4.3). All slices use the same conventions:

- `createEntityAdapter` for normalised collections (cases, evidence, runs, notifications) with sorted ids and generated selectors;
- a uniform `AsyncState = { status: 'idle' | 'loading' | 'succeeded' | 'failed', error }` for every request, tracked separately per resource where needed (e.g. evidence load state per case, start state per case);
- `createAsyncThunk.withTypes<{ extra: XDeps; rejectValue: string }>()`, so every thunk is fully typed and its errors are normalised to readable messages;
- memoised selectors (`createSelector`) for derived data such as visible cases, evidence of one case, active run count and unread count.

### 4.2 Dependency injection

DI works at two levels.

**Thunks.** Each feature declares the dependencies it needs as an interface: `CasesDeps { casesApi }`, `AuthDeps { authApi, tokenStore }`, and so on. `app/services.ts` builds one container that satisfies all of these interfaces and passes it to the thunk middleware as `extraArgument`. A feature therefore depends on an abstraction it owns (dependency inversion). Tests substitute a store backed by a fresh in-memory server and an in-memory token store, without any module mocking.

**Components.** `core/di` implements a small **hierarchical injector** on top of React Context: `createToken<T>()`, `provide(token, value)`, `<DependencyProvider bindings>` and `useInject(token)`. A nested provider inherits its parent's bindings and overrides some of them, like Angular's hierarchical injectors. The analytics feature resolves `AnalyticsApiToken` this way. A unit test checks that resolution is hierarchical and that a missing binding produces a clear error.

The transport is injected the same way. `HttpClient` is an interface with two implementations, `createFetchHttpClient` (real REST, bearer token, 401 handling) and `createMockHttpClient` (in-browser server with simulated latency and failures). `VITE_API_MODE` selects one in the composition root. No feature code changes when switching.

### 4.3 Shared services and reusable hooks

- `useAsync(factory, deps)` — a reducer-based local async state machine that ignores out-of-order responses and keeps old data while re-fetching;
- `usePolling(callback, interval, enabled)` — interval with the latest-callback ref; it stops automatically when `enabled` becomes false;
- `useDebouncedValue`, `useClickOutside`, `useDocumentTitle`;
- `AsyncView` — one component that renders the correct UI for each request phase (spinner, error with *Retry*, empty state, content) and keeps content visible during background refreshes.

The **analytics** feature combines `useInject` and `useAsync`. Its data is read-only and needed by one screen only, so putting it in global state would add boilerplate without benefit. This contrast is deliberate and is discussed in Section 6.

### 4.4 Mock REST backend and agent engine

`core/mock` is a small REST server that runs in the browser. It has a router with path parameters, bearer-token authentication, input validation, proper status codes (201, 202, 204, 401, 404, 409, 422) and a database persisted to `localStorage`. `agentEngine.ts` is a **deterministic stand-in for the LLM agents**. It follows the method's stages:

1. **Planner** — splits the hypothesis into sub-questions (one per evidence topic);
2. **Collector** — retrieves evidence and discards sources with reliability below 0.3;
3. **Analyst** — drafts one claim per topic with supporting and contradicting evidence;
4. **Verifier** — computes confidence = (Σ reliability of supporting evidence + 0.25) / (Σ all reliability + 0.5). A *corroboration rule* caps single-source claims, and the cap gets stricter with more verification rounds. The verifier then assigns a verdict: *supported*, *contested* or *insufficient*;
5. **Reporter** — writes the conclusion with citations and an evidence-weighted overall confidence.

A run is stored as a precomputed script and "materialised" against the current time, so steps finish one after another. A real backend would stream LLM outputs, but the frontend contract stays the same. Historical runs are seeded so the dashboard has data from the first launch.

## 5. Asynchronous state management

**Data retrieval.** All server data comes through feature APIs → `HttpClient` → mock or REST backend, with configurable latency (default 450 ms) and failure rate (0–100%, adjustable in *Settings*). This makes every loading and error path easy to demonstrate.

**Loading / success / error.** Every thunk drives an `AsyncState` through `pending → fulfilled | rejected`. Containers render it with `AsyncView`. User-initiated failures also produce a toast through one global listener (`isRejectedWithValue`). Background polling failures and session-restore failures stay silent on purpose.

**Predictable updates.** Several techniques prevent race conditions and inconsistent UI:

- *Request-id guard.* `fetchCases.pending` stores `meta.requestId`, and a response is applied only if it belongs to the latest request. A slow response to an older search therefore cannot overwrite a newer one. Previous requests are also aborted when filters change. This is unit-tested.
- *Optimistic updates with rollback.* Removed evidence goes into a `pendingRemoval` buffer and is restored if the server rejects the deletion. Notifications are marked read immediately.
- *Polling with a terminal condition.* `useRunPolling` polls only while a run is `queued` or `running`.
- *Transition detection by state diff.* The "run finished" listener compares run states before and after **any** run update, whether a single poll or a list refresh. The notification therefore fires exactly once, whichever request first sees the transition. An integration test found the original single-action version of this listener missing the event in exactly that situation, which led to this design.
- *Session reset.* All user-specific slices reset on `sessionCleared`. A `401` from any request signs the user out once, but only when a token existed, so a wrong password is not treated as an expired session.

**Communication between independent components** is shown in four places: the listener mediator (investigation → notifications/cases; evidence → investigation/cases; settings → persistence and transport); the citation → evidence highlight in the case workspace; the dashboard re-fetching analytics when the number of active runs changes (`refreshKey`); and the header bell, which updates live when any feature produces a notification.

## 6. Architectural evaluation

### 6.1 Patterns used and why

| Pattern | Where | Benefit |
|---|---|---|
| Feature-based (vertical-slice) modules | `features/*` | A change to one business capability stays in one folder; features can be developed and tested independently |
| Layered architecture with enforced boundaries | `app → pages → features → shared/core` + ESLint | Dependency direction is checked automatically, not only by convention |
| Container / Presenter | `containers/` vs `ui/` | Presenters are pure and reusable (e.g. `CaseTable` on two screens); store logic is concentrated in containers |
| Repository / data-access layer | `api/` + `HttpClient` | The UI is independent of endpoints and transport; the backend can be swapped |
| Dependency injection | thunk `extra`, `DependencyProvider` | Dependency inversion, easy testing, Angular-like hierarchical overrides |
| Mediator / event-driven integration | `listeners.ts` | Features communicate through actions without knowing each other |
| Composition root | `app/services.ts`, `bootstrap.ts` | One place decides which implementations are used |
| Route-level code splitting | `React.lazy` in `router.tsx` | Recharts (≈ 400 kB) loads only with the dashboard chunk |

### 6.2 Scalability and maintainability risks

1. **The mediator can grow into a "god module".** As features multiply, `listeners.ts` could become a long list of unrelated reactions. *Mitigation:* split it per integration (`listeners/runLifecycle.ts`, `listeners/evidence.ts`) and test each one, as the integration tests already do.
2. **Server-cache code is written by hand.** Request tracking, per-resource status maps and re-fetch triggers are written manually. With twenty or more endpoints this becomes repetitive and easy to get wrong. *Mitigation:* migrate data fetching to **RTK Query** (same store, tag-based cache invalidation and polling built in) and keep slices only for client state such as filters, stale flags and preferences.
3. **Polling does not scale** for many concurrent runs or users. A production agent backend should push progress over **Server-Sent Events or WebSockets**. Because the polling sits behind `useRunPolling` and `fetchRun`, only these two units would change.
4. **Shared contracts couple features.** All DTOs live in one file, which is convenient for a single team but becomes a bottleneck for several teams. *Mitigation:* generate contracts from an OpenAPI specification of the backend.
5. **One global store.** Every slice reducer receives every action. At this size the cost is negligible; for much larger apps, slices can be injected lazily (`combineSlices().inject`) together with their routes.
6. **The mock can drift from the real API.** Mitigations: shared contracts, a single `HttpClient` seam, and contract tests against the real service once it exists.

### 6.3 Comparison with alternative architectures

| Criterion | **Chosen: feature slices + RTK + DI** | Layer-by-type (`components/`, `reducers/`, `services/`) | Feature-Sliced Design (FSD) | Micro-frontends (Module Federation) | Context API only |
|---|---|---|---|---|---|
| Locality of change | High — one folder per capability | Low — one change touches many folders | High | Very high | Medium |
| Coupling control | Enforced by lint rules | Implicit, erodes over time | Enforced by a strict layer standard | Physical separation | Implicit |
| Learning curve / ceremony | Moderate | Low | High (6 layers, slices, segments) | Very high (build, deploy, versioning) | Low |
| Async / server state | Thunks + listeners, predictable, inspectable in DevTools | Same tooling, spread out | Same | Per-app, duplicated | Manual; frequent re-renders of all consumers |
| Fit for 1 developer / 7 modules | ✔ | ✔ but degrades | Heavy | Overkill | Works but does not scale |

**Layer-by-type** is the most common starting point for React projects. It is simple, but it groups code by technical role rather than by business capability, so independent development of modules, which the assignment requires, is not supported. **Feature-Sliced Design** is the closest alternative. Evidentia borrows its ideas of public APIs and one-way dependencies but uses fewer layers (no separate `entities`/`widgets`), because seven features do not justify FSD's ceremony; migrating later would be mostly a matter of moving files. **Micro-frontends** give the strongest isolation and independent deployment, but they add build and runtime complexity that only pays off with several teams. **Context API only** would make every remote request a hand-written reducer, and every context change re-renders all consumers. Redux Toolkit provides selector-based subscriptions, DevTools time travel and the listener middleware, which the inter-feature communication relies on.

Compared with **Angular**, the other option in the assignment, the design keeps Angular's strongest ideas (hierarchical DI, core/shared/feature separation, standalone feature boundaries) and uses React's lighter component model and larger visualisation ecosystem.

### 6.4 Justification of technologies

- **React 19 + TypeScript (strict)** — a component model suited to the Container/Presenter split; strict types follow DTOs from the API through thunks to props.
- **Redux Toolkit** — predictable, traceable state transitions, important for a reasoning tool where the investigator must trust what the UI shows. Entity adapters, typed thunks and the listener middleware cover every requirement of Task 3 without extra libraries.
- **React Router (lazy routes)** — code splitting per screen.
- **Recharts** — declarative SVG charts. Colours come from validated CSS tokens and update when the theme changes; every chart has a table view, so information is never conveyed by colour alone.
- **Vite + Vitest + ESLint flat config** — fast feedback, one toolchain for build and tests, and machine-checked architecture rules. **GitHub Actions** runs lint, type-check, tests and build on every push.

## 7. Quality assurance

The test suite (18 tests, Vitest + Testing Library) covers: scoring and corroboration rules of the agent engine and the step-by-step run materialisation; the cases slice (stale-response guard, error payloads, filter merging); hierarchical DI resolution; `AsyncView` states; and **integration tests** that start the real store, services, listeners and mock API together: rejected login, a full agent run ending in a notification, stale-marking after evidence changes, and a simulated network failure ending in an error state and toast. The code passes `tsc --strict` and ESLint with zero warnings.

## 8. Conclusion

Evidentia implements a modular SPA architecture in which seven functional modules are separate vertical slices with explicit public APIs and automatically enforced boundaries. Global state and asynchronous workflows use Redux Toolkit. Dependencies are injected both into thunks and into components. Independent features communicate through a mediator, through page composition and through shared contracts. The architecture serves the dissertation directly: it provides the interface for the multi-agent evidence-reasoning method, with claim-level traceability to evidence, live progress of each agent, and analytics on reasoning quality. Next steps are connecting the real LLM orchestration service via `VITE_API_MODE=rest`, replacing polling with server-sent events, and moving server-cache logic to RTK Query.
