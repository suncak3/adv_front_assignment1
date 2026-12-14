# Project structure

The source tree follows a **layered, feature-based architecture**. The rule is simple: **a module may import only from its own layer's public API or from layers below it**.

```
app  →  pages  →  features  →  shared, core
```

ESLint enforces this rule (see [`eslint.config.js`](../eslint.config.js)).

```
src/
├── main.tsx                       Entry point: bootstrap → <AppProviders> → <App>
├── vite-env.d.ts                  Typed environment variables (VITE_API_MODE, VITE_API_URL)
│
├── app/                           COMPOSITION ROOT — the only layer that knows every feature
│   ├── bootstrap.ts               Builds services → store, restores settings, binds the 401 handler
│   ├── services.ts                DI container: chooses HttpClient (mock | REST), creates feature APIs
│   ├── store.ts                   configureStore: root reducer, thunk extra = services, listener middleware
│   ├── listeners.ts               Mediator: cross-feature reactions (run finished, evidence changed, errors…)
│   ├── hooks.ts                   Typed useAppDispatch / useAppSelector (the only app import features may use)
│   ├── router.tsx                 Lazy routes + RequireAuth guard
│   ├── App.tsx                    Session restore, theme application, RouterProvider
│   ├── providers/AppProviders.tsx Redux <Provider> + <DependencyProvider> bindings
│   ├── layout/AppLayout.tsx       Shell: sidebar, top bar (theme toggle, bell, user menu), toasts
│   └── app.integration.test.ts    Store + services + listeners + mock API working together
│
├── pages/                         SCREENS — compose features, no business logic
│   ├── LoginPage.tsx
│   ├── DashboardPage.tsx          analytics + cases widget; refetches analytics when active runs change
│   ├── CasesPage.tsx
│   ├── CaseWorkspacePage.tsx      cases + investigation + evidence; mediates citation → highlight
│   ├── RunsPage.tsx · NotificationsPage.tsx · SettingsPage.tsx · ProfilePage.tsx · NotFoundPage.tsx
│
├── features/                      INDEPENDENT VERTICAL SLICES
│   ├── auth/
│   │   ├── api/authApi.ts         login, me, logout, updateProfile
│   │   ├── model/authSlice.ts     session / login / profile async state, thunks, selectors
│   │   ├── ui/                    LoginForm, ProfileForm (presentational)
│   │   ├── containers/            LoginContainer, ProfileContainer, UserMenu, RequireAuth
│   │   └── index.ts               public API
│   ├── cases/
│   │   ├── api/casesApi.ts
│   │   ├── model/casesSlice.ts    entity adapter, filters, request-id guard against stale responses
│   │   ├── ui/                    CaseTable, CaseFiltersBar, CaseForm, CaseSummary, caseTones
│   │   ├── containers/            CasesListContainer, CaseSummaryContainer, RecentCasesWidget
│   │   ├── hooks/useCaseTitle.ts
│   │   └── index.ts
│   ├── evidence/
│   │   ├── api/evidenceApi.ts
│   │   ├── model/evidenceSlice.ts per-case load state, optimistic removal with rollback buffer
│   │   ├── ui/                    EvidenceList (highlight + scroll), EvidenceForm, evidenceMeta
│   │   ├── containers/EvidencePanelContainer.tsx
│   │   └── index.ts
│   ├── investigation/             ← the dissertation's multi-agent method
│   │   ├── api/investigationApi.ts
│   │   ├── model/investigationSlice.ts  runs, start state, stale flags, active-run selectors
│   │   ├── model/agents.ts        agent roster (planner, collector, analyst, verifier, reporter)
│   │   ├── hooks/useRunPolling.ts polls an active run until it reaches a terminal state
│   │   ├── ui/                    AgentPipeline, ClaimsTable, CitationChip, RunHistory, StartRunControls…
│   │   ├── containers/            InvestigationPanelContainer, RunsOverviewContainer
│   │   └── index.ts
│   ├── analytics/
│   │   ├── api/analyticsApi.ts    + AnalyticsApiToken (DI token)
│   │   ├── hooks/                 useAnalyticsSummary (useInject + useAsync), useChartTheme
│   │   ├── ui/                    ChartCard (chart/table switch), charts (Recharts)
│   │   ├── containers/AnalyticsDashboardContainer.tsx
│   │   └── index.ts
│   ├── notifications/
│   │   ├── api/notificationsApi.ts
│   │   ├── model/notificationsSlice.ts  inbox, toasts, pushNotification (public input)
│   │   ├── ui/                    NotificationList, kindIcon
│   │   ├── containers/            NotificationBell, NotificationsPageContainer, ToastContainer
│   │   └── index.ts
│   └── settings/
│       ├── api/settingsApi.ts     demo data reset
│       ├── model/settingsSlice.ts preferences (theme, notifications, mock network)
│       ├── hooks/useApplyTheme.ts
│       ├── ui/SettingsForm.tsx
│       ├── containers/            SettingsContainer, ThemeToggle
│       └── index.ts
│
├── shared/                        REUSABLE, DOMAIN-AGNOSTIC
│   ├── api/contracts.ts           REST DTOs — single source of truth for the wire format
│   ├── hooks/                     useAsync, usePolling, useDebouncedValue, useClickOutside, useDocumentTitle
│   ├── ui/                        Button, Card, Badge, AsyncView, States, Modal, Field, StatTile, ConfidenceMeter…
│   ├── lib/                       format, cx, id
│   ├── model/session.ts           sessionCleared — cross-cutting reset action
│   └── types/async.ts             AsyncStatus / AsyncState
│
├── core/                          INFRASTRUCTURE
│   ├── http/                      HttpClient interface, fetch + mock implementations, ApiError, HTTP_CLIENT token
│   ├── di/                        createToken, provide, DependencyProvider (hierarchical), useInject
│   ├── storage/                   typed localStorage wrapper, TokenStore
│   └── mock/                      in-browser REST backend
│       ├── server.ts              router, auth, validation, status codes, network simulation
│       ├── db.ts                  in-memory DB persisted to localStorage, reset
│       ├── seed.ts                demo users, cases, evidence, notifications, historical runs
│       └── agentEngine.ts         deterministic multi-agent reasoning (scoring, run materialisation)
│
├── styles/global.css              design tokens, light/dark themes, component styles
└── test/                          test setup and helpers (createTestApp, memoryTokenStore)
```

## Responsibilities by layer

| Layer | Responsibility | May import | Must not import |
| --- | --- | --- | --- |
| `app` | Wire everything: choose implementations, create the store, connect features | everything | — |
| `pages` | Arrange features on a screen, pass callbacks between them | features (public API), shared, `app/hooks` | feature internals |
| `features/*/containers` | Read the store, dispatch actions, pass data to presenters | own model/ui/hooks, shared, `app/hooks` | other features |
| `features/*/ui` | Render props, emit callbacks | shared | store, API |
| `features/*/model` | State transitions, async workflows, selectors | own api, shared, core types | React components |
| `features/*/api` | Map operations to HTTP endpoints | `core/http`, shared contracts | Redux, React |
| `shared` | Generic UI, hooks, types | `core` (types only) | features, app, pages |
| `core` | Transport, DI, storage, mock backend | shared contracts/lib | features, app, pages |

## Adding a new feature (checklist)

1. Create `src/features/<name>/` with `api/`, `model/`, `ui/`, `containers/`, `index.ts`.
2. Declare the dependencies it needs as an interface (`<Name>Deps`) and use it as the thunk `extra` type.
3. Add the API factory to `app/services.ts` and the reducer to `app/store.ts`.
4. Add the name to the `FEATURES` list in `eslint.config.js` so its boundaries are enforced.
5. Connect it to other features only through actions, in `app/listeners.ts`, or through composition in a page.
