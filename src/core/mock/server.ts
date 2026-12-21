import type {
  AnalyticsSummaryDto,
  CaseDto,
  CaseStatus,
  ClaimVerdict,
  CreateCaseRequest,
  CreateEvidenceRequest,
  EvidenceType,
  LoginRequest,
  NotificationDto,
  StartRunRequest,
  UpdateCaseRequest,
  UpdateProfileRequest,
} from '@/shared/api/contracts';
import type { HttpRequest } from '@/core/http/HttpClient';
import { createId } from '@/shared/lib/id';
import { AGENT_ORDER, buildRunScript, materializeRun, MODEL_NAME } from './agentEngine';
import { generateArchive } from './archive';
import { MockDatabase } from './db';
import { DEMO_PASSWORD } from './seed';

export interface MockResponse {
  status: number;
  body: unknown;
}

export interface NetworkConfig {
  latencyMs: number;
  errorRate: number;
}

interface Ctx {
  params: Record<string, string>;
  query: Record<string, string | number | undefined>;
  body: unknown;
  userId: string | null;
}

type Handler = (ctx: Ctx) => MockResponse;

const ok = (body: unknown, status = 200): MockResponse => ({ status, body });
const fail = (status: number, message: string): MockResponse => ({ status, body: { message } });

/**
 * A tiny REST server living in the browser. It owns the data, validates input,
 * enforces authentication and returns proper status codes, so the client is written
 * exactly as it would be against a real backend.
 */
export class MockServer {
  private routes: Array<{ method: string; pattern: RegExp; keys: string[]; handler: Handler; public: boolean }> = [];
  private network: NetworkConfig = { latencyMs: 450, errorRate: 0 };

  constructor(readonly db: MockDatabase = new MockDatabase()) {
    this.registerRoutes();
  }

  configureNetwork(config: Partial<NetworkConfig>): void {
    this.network = { ...this.network, ...config };
  }

  getNetworkConfig(): NetworkConfig {
    return this.network;
  }

  handle(req: HttpRequest & { token: string | null }): MockResponse {
    const path = req.url.split('?')[0];
    for (const route of this.routes) {
      if (route.method !== req.method) continue;
      const match = route.pattern.exec(path);
      if (!match) continue;
      const params = Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(match[i + 1])]));
      const userId = req.token ? (this.db.state.sessions[req.token] ?? null) : null;
      if (!route.public && !userId) return fail(401, 'Session expired. Please sign in again.');
      try {
        return route.handler({ params, query: req.query ?? {}, body: req.body, userId });
      } catch (e) {
        return fail(500, e instanceof Error ? e.message : 'Internal server error');
      }
    }
    return fail(404, `No route for ${req.method} ${path}`);
  }

  private on(method: string, path: string, handler: Handler, isPublic = false) {
    const keys: string[] = [];
    const pattern = new RegExp(
      '^' +
        path.replace(/:(\w+)/g, (_, key) => {
          keys.push(key);
          return '([^/]+)';
        }) +
        '$',
    );
    this.routes.push({ method, pattern, keys, handler, public: isPublic });
  }

  private toCaseDto(caseId: string): CaseDto | null {
    const { cases, evidence, runs } = this.db.state;
    const c = cases.find((x) => x.id === caseId);
    if (!c) return null;
    const lastRun = runs
      .filter((r) => r.caseId === caseId)
      .map((r) => materializeRun(r))
      .filter((r) => r.status === 'completed')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    return {
      ...c,
      evidenceCount: evidence.filter((e) => e.caseId === caseId).length,
      lastConfidence: lastRun?.overallConfidence ?? null,
    };
  }

  private registerRoutes() {
    const db = this.db;

    /* ---------- auth ---------- */
    this.on(
      'POST',
      '/auth/login',
      ({ body }) => {
        const { email, password } = (body ?? {}) as LoginRequest;
        const user = db.state.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
        if (!user || password !== DEMO_PASSWORD) return fail(401, 'Invalid email or password');
        const token = createId('tok');
        db.write((s) => (s.sessions[token] = user.id));
        return ok({ token, user });
      },
      true,
    );
    this.on('GET', '/auth/me', ({ userId }) => ok(db.state.users.find((u) => u.id === userId)));
    this.on('POST', '/auth/logout', ({ userId }) => {
      db.write((s) => {
        for (const [t, id] of Object.entries(s.sessions)) if (id === userId) delete s.sessions[t];
      });
      return ok(null, 204);
    });
    this.on('PATCH', '/users/me', ({ userId, body }) => {
      const patch = body as UpdateProfileRequest;
      if (patch.fullName !== undefined && patch.fullName.trim().length < 2) return fail(422, 'Name is too short');
      return ok(
        db.write((s) => {
          const user = s.users.find((u) => u.id === userId)!;
          Object.assign(user, patch);
          return user;
        }),
      );
    });

    /* ---------- cases ---------- */
    this.on('GET', '/cases', ({ query }) => {
      const search = String(query.search ?? '').toLowerCase();
      const status = query.status as CaseStatus | undefined;
      const list = db.state.cases
        .filter((c) => !status || c.status === status)
        .filter((c) => !search || `${c.title} ${c.description}`.toLowerCase().includes(search))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((c) => this.toCaseDto(c.id)!);
      return ok(list);
    });
    this.on('GET', '/cases/:id', ({ params }) => {
      const dto = this.toCaseDto(params.id);
      return dto ? ok(dto) : fail(404, 'Case not found');
    });
    this.on('POST', '/cases', ({ body, userId }) => {
      const req = body as CreateCaseRequest;
      if (!req?.title || req.title.trim().length < 4) return fail(422, 'Title must be at least 4 characters');
      if (!req.hypothesis || req.hypothesis.trim().length < 10) return fail(422, 'Describe the hypothesis (min. 10 characters)');
      const user = db.state.users.find((u) => u.id === userId)!;
      const now = new Date().toISOString();
      const id = createId('c');
      db.write((s) =>
        s.cases.push({ ...req, id, status: 'open', leadInvestigator: user.fullName, createdAt: now, updatedAt: now }),
      );
      return ok(this.toCaseDto(id), 201);
    });
    this.on('PATCH', '/cases/:id', ({ params, body }) => {
      const exists = db.state.cases.some((c) => c.id === params.id);
      if (!exists) return fail(404, 'Case not found');
      db.write((s) => {
        const c = s.cases.find((x) => x.id === params.id)!;
        Object.assign(c, body as UpdateCaseRequest, { updatedAt: new Date().toISOString() });
      });
      return ok(this.toCaseDto(params.id));
    });
    this.on('DELETE', '/cases/:id', ({ params }) => {
      db.write((s) => {
        s.cases = s.cases.filter((c) => c.id !== params.id);
        s.evidence = s.evidence.filter((e) => e.caseId !== params.id);
        s.runs = s.runs.filter((r) => r.caseId !== params.id);
      });
      return ok(null, 204);
    });

    /* ---------- evidence ---------- */
    this.on('GET', '/cases/:id/evidence', ({ params }) =>
      ok(
        db.state.evidence
          .filter((e) => e.caseId === params.id)
          .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt)),
      ),
    );
    this.on('POST', '/cases/:id/evidence', ({ params, body }) => {
      const req = body as CreateEvidenceRequest;
      if (!db.state.cases.some((c) => c.id === params.id)) return fail(404, 'Case not found');
      if (!req?.title?.trim() || !req.topic?.trim()) return fail(422, 'Title and topic are required');
      if (!(req.reliability >= 0 && req.reliability <= 1)) return fail(422, 'Reliability must be between 0 and 1');
      const item = { ...req, id: createId('e'), caseId: params.id, collectedAt: new Date().toISOString() };
      db.write((s) => {
        s.evidence.push(item);
        s.cases.find((c) => c.id === params.id)!.updatedAt = item.collectedAt;
      });
      return ok(item, 201);
    });
    this.on('DELETE', '/evidence/:id', ({ params }) => {
      db.write((s) => (s.evidence = s.evidence.filter((e) => e.id !== params.id)));
      return ok(null, 204);
    });

    /* ---------- investigation runs ---------- */
    this.on('GET', '/runs', ({ query }) =>
      ok(
        db.state.runs
          .filter((r) => !query.caseId || r.caseId === query.caseId)
          .map((r) => materializeRun(r))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      ),
    );
    this.on('GET', '/runs/:id', ({ params }) => {
      const run = db.state.runs.find((r) => r.id === params.id);
      return run ? ok(materializeRun(run)) : fail(404, 'Run not found');
    });
    this.on('POST', '/cases/:id/runs', ({ params, body }) => {
      const caseDto = this.toCaseDto(params.id);
      if (!caseDto) return fail(404, 'Case not found');
      if (caseDto.status === 'closed') return fail(409, 'Closed cases cannot be re-investigated');
      const active = db.state.runs
        .filter((r) => r.caseId === params.id)
        .some((r) => ['queued', 'running'].includes(materializeRun(r).status));
      if (active) return fail(409, 'An investigation is already running for this case');
      const depth = ((body as StartRunRequest)?.verificationDepth ?? 2) as 1 | 2 | 3;
      const evidence = db.state.evidence.filter((e) => e.caseId === params.id);
      const stored = {
        id: createId('r'),
        caseId: params.id,
        caseTitle: caseDto.title,
        model: MODEL_NAME,
        startedAtMs: Date.now() + 1200, // briefly "queued"
        script: buildRunScript(caseDto, evidence, depth),
      };
      db.write((s) => {
        s.runs.push(stored);
        const c = s.cases.find((x) => x.id === params.id)!;
        if (c.status === 'open') c.status = 'in_progress';
      });
      return ok(materializeRun(stored), 202);
    });

    /* ---------- notifications ---------- */
    this.on('GET', '/notifications', () =>
      ok([...db.state.notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    );
    this.on('POST', '/notifications', ({ body }) => {
      const n = body as NotificationDto;
      if (!n?.id || !n.title) return fail(422, 'Notification id and title are required');
      db.write((s) => {
        s.notifications.push(n);
        s.notifications = s.notifications.slice(-100); // keep the inbox bounded
      });
      return ok(n, 201);
    });
    this.on('PATCH', '/notifications/:id/read', ({ params }) =>
      ok(
        db.write((s) => {
          const n = s.notifications.find((x) => x.id === params.id);
          if (n) n.read = true;
          return n ?? null;
        }),
      ),
    );
    this.on('POST', '/notifications/read-all', () => {
      db.write((s) => s.notifications.forEach((n) => (n.read = true)));
      return ok(null, 204);
    });

    /* ---------- analytics ---------- */
    this.on('GET', '/analytics/summary', ({ query }) => {
      const days = Number(query.days ?? 30);
      const since = Date.now() - days * 86_400_000;
      const { cases, evidence } = db.state;
      const runs = db.state.runs.filter((r) => r.startedAtMs >= since).map((r) => ({ stored: r, dto: materializeRun(r) }));
      const completed = runs.filter((r) => r.dto.status === 'completed');
      const confidences = completed.map((r) => r.dto.overallConfidence).filter((c): c is number => c != null);

      const statuses: CaseStatus[] = ['open', 'in_progress', 'closed'];
      const types: EvidenceType[] = ['document', 'log', 'testimony', 'transaction', 'media'];
      const verdicts: ClaimVerdict[] = ['supported', 'contested', 'insufficient'];
      const claims = completed.flatMap((r) => r.dto.claims);

      const summary: AnalyticsSummaryDto = {
        totals: {
          cases: cases.length,
          openCases: cases.filter((c) => c.status !== 'closed').length,
          evidence: evidence.length,
          runs: runs.length,
          avgConfidence: confidences.length ? confidences.reduce((a, b) => a + b, 0) / confidences.length : null,
        },
        casesByStatus: statuses.map((status) => ({ status, count: cases.filter((c) => c.status === status).length })),
        evidenceByType: types
          .map((type) => ({ type, count: evidence.filter((e) => e.type === type).length }))
          .sort((a, b) => b.count - a.count),
        confidenceTrend: completed
          .filter((r) => r.dto.overallConfidence != null)
          .sort((a, b) => a.stored.startedAtMs - b.stored.startedAtMs)
          .map((r) => ({ date: r.dto.createdAt, confidence: r.dto.overallConfidence!, caseTitle: r.dto.caseTitle })),
        agentDurations: AGENT_ORDER.map((agent) => {
          const ds = completed.map((r) => r.stored.script.durations[agent] / 1000);
          return { agent, avgSeconds: ds.length ? Math.round((ds.reduce((a, b) => a + b, 0) / ds.length) * 10) / 10 : 0 };
        }),
        verdicts: verdicts.map((verdict) => ({ verdict, count: claims.filter((c) => c.verdict === verdict).length })),
      };
      return ok(summary);
    });

    /* ---------- evidence archive (organisation-wide explorer) ---------- */
    this.on('GET', '/evidence/archive', ({ query }) => {
      const size = Math.min(20_000, Math.max(100, Math.round(Number(query.size ?? 5000)) || 5000));
      return ok(generateArchive(db.state, size));
    });

    /* ---------- developer tools ---------- */
    this.on('POST', '/dev/reset', () => {
      db.reset();
      return ok(null, 204);
    });
  }
}
