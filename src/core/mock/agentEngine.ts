import type {
  AgentRole,
  AgentStepDto,
  CaseDto,
  ClaimDto,
  ClaimVerdict,
  EvidenceDto,
  EvidenceRefDto,
  InvestigationRunDto,
} from '@/shared/api/contracts';

/**
 * Deterministic stand-in for the LLM multi-agent backend.
 *
 * In the dissertation system each role is an LLM agent with its own prompt and tools:
 *   planner   - decomposes the hypothesis into verifiable sub-questions (topics);
 *   collector - retrieves and filters evidence for every sub-question;
 *   analyst   - drafts claims and links each claim to supporting / contradicting evidence;
 *   verifier  - cross-examines claims (debate rounds), scores confidence, flags weak support;
 *   reporter  - writes an evidence-grounded conclusion with citations.
 *
 * Here the reasoning is computed with transparent rules so the frontend can be developed
 * and demonstrated without an LLM provider. The output format matches the real API.
 */

export const AGENT_ORDER: AgentRole[] = ['planner', 'collector', 'analyst', 'verifier', 'reporter'];
export const MODEL_NAME = 'mock-llm-orchestrator (deterministic)';

const RELIABILITY_THRESHOLD = 0.3;

/** Pre-computed run: what each agent will output and how long it takes. */
export interface RunScript {
  durations: Record<AgentRole, number>; // ms
  outputs: Record<AgentRole, { output: string; citations: string[] }>;
  failAt: AgentRole | null;
  failReason: string | null;
  claims: ClaimDto[];
  overallConfidence: number | null;
  report: string | null;
}

export interface StoredRun {
  id: string;
  caseId: string;
  caseTitle: string;
  model: string;
  startedAtMs: number;
  script: RunScript;
}

const ref = (e: EvidenceDto): EvidenceRefDto => ({ id: e.id, title: e.title, reliability: e.reliability });
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const round2 = (x: number) => Math.round(x * 100) / 100;

/**
 * Confidence = smoothed share of reliability mass that supports the claim.
 * A claim backed by a single source is capped (corroboration rule), and the cap
 * gets stricter as the verifier performs more cross-examination rounds.
 */
export function scoreClaim(supporting: EvidenceDto[], contradicting: EvidenceDto[], depth: 1 | 2 | 3) {
  const s = sum(supporting.map((e) => e.reliability));
  const c = sum(contradicting.map((e) => e.reliability));
  let confidence = (s + 0.25) / (s + c + 0.5);
  if (supporting.length < 2) confidence = Math.min(confidence, 0.7 - 0.05 * (depth - 1));
  confidence = round2(confidence);
  const verdict: ClaimVerdict =
    supporting.length === 0 || confidence < 0.45
      ? contradicting.length > 0
        ? 'contested'
        : 'insufficient'
      : confidence >= 0.7
        ? 'supported'
        : contradicting.length > 0
          ? 'contested'
          : 'insufficient';
  return { confidence, verdict };
}

export function buildRunScript(caseDto: CaseDto, allEvidence: EvidenceDto[], depth: 1 | 2 | 3): RunScript {
  const durations: Record<AgentRole, number> = {
    planner: 2200,
    collector: 2800,
    analyst: 3600,
    verifier: 1800 + depth * 1400,
    reporter: 2400,
  };
  const empty = { output: '', citations: [] as string[] };
  const outputs: RunScript['outputs'] = { planner: empty, collector: empty, analyst: empty, verifier: empty, reporter: empty };

  const topics = [...new Set(allEvidence.map((e) => e.topic))];
  outputs.planner = {
    output: topics.length
      ? `Decomposed the hypothesis "${caseDto.hypothesis}" into ${topics.length} verifiable sub-question(s): ${topics
          .map((t) => `«${t}»`)
          .join(', ')}. Dispatched collection tasks per sub-question.`
      : `Decomposed the hypothesis into sub-questions, but the case has no evidence to plan against.`,
    citations: [],
  };

  const usable = allEvidence.filter((e) => e.reliability >= RELIABILITY_THRESHOLD);
  const discarded = allEvidence.length - usable.length;

  if (usable.length === 0) {
    return {
      durations,
      outputs: {
        ...outputs,
        collector: { output: 'Retrieval returned no usable evidence for this case.', citations: [] },
      },
      failAt: 'collector',
      failReason: 'No evidence is attached to this case - add evidence before starting an investigation.',
      claims: [],
      overallConfidence: null,
      report: null,
    };
  }

  const byType = Object.entries(
    usable.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.type]: (acc[e.type] ?? 0) + 1 }), {}),
  )
    .map(([t, k]) => `${k} ${t}`)
    .join(', ');
  outputs.collector = {
    output: `Retrieved ${usable.length} evidence item(s) (${byType}). ${
      discarded ? `Discarded ${discarded} item(s) below reliability ${RELIABILITY_THRESHOLD}.` : 'No items discarded.'
    }`,
    citations: usable.map((e) => e.id),
  };

  const claims: ClaimDto[] = topics
    .map((topic, i) => {
      const items = usable.filter((e) => e.topic === topic);
      const supporting = items.filter((e) => e.stance === 'supports');
      const contradicting = items.filter((e) => e.stance === 'contradicts');
      if (supporting.length + contradicting.length === 0) return null;
      const { confidence, verdict } = scoreClaim(supporting, contradicting, depth);
      const statement =
        verdict === 'supported'
          ? `${topic}: corroborated by ${supporting.length} independent source(s).`
          : verdict === 'contested'
            ? `${topic}: evidence conflicts (${supporting.length} for, ${contradicting.length} against); requires further inquiry.`
            : `${topic}: support is too thin to draw a conclusion.`;
      return {
        id: `cl_${i + 1}`,
        topic,
        statement,
        confidence,
        verdict,
        supporting: supporting.map(ref),
        contradicting: contradicting.map(ref),
      } satisfies ClaimDto;
    })
    .filter((c): c is ClaimDto => c !== null);

  outputs.analyst = {
    output: claims.length
      ? `Drafted ${claims.length} claim(s): ${claims
          .map((c) => `"${c.topic}" (${c.supporting.length} for / ${c.contradicting.length} against)`)
          .join('; ')}.`
      : 'Evidence is neutral with respect to the hypothesis; no claims could be drafted.',
    citations: claims.flatMap((c) => [...c.supporting, ...c.contradicting].map((r) => r.id)),
  };

  const count = (v: ClaimVerdict) => claims.filter((c) => c.verdict === v).length;
  const singleSource = claims.filter((c) => c.supporting.length === 1).map((c) => c.topic);
  outputs.verifier = {
    output: `Ran ${depth} cross-examination round(s) over ${claims.length} claim(s): ${count('supported')} supported, ${count(
      'contested',
    )} contested, ${count('insufficient')} insufficient.${
      singleSource.length ? ` Single-source claims capped: ${singleSource.join(', ')}.` : ''
    }`,
    citations: claims.flatMap((c) => c.contradicting.map((r) => r.id)),
  };

  const weights = claims.map((c) => c.supporting.length + c.contradicting.length);
  const overallConfidence = claims.length
    ? round2(sum(claims.map((c, i) => c.confidence * weights[i])) / sum(weights))
    : null;

  const conclusion =
    overallConfidence == null
      ? 'The hypothesis can be neither confirmed nor refuted with the current evidence.'
      : overallConfidence >= 0.7
        ? 'The available evidence supports the hypothesis.'
        : overallConfidence >= 0.5
          ? 'The hypothesis is plausible but contested; targeted evidence collection is recommended.'
          : 'The evidence does not support the hypothesis at this time.';

  const report = [
    `Case: ${caseDto.title}`,
    `Hypothesis: ${caseDto.hypothesis}`,
    '',
    `Conclusion: ${conclusion}`,
    '',
    ...claims.map(
      (c) =>
        `- [${c.verdict.toUpperCase()} ${Math.round(c.confidence * 100)}%] ${c.statement} ` +
        `Sources: ${[...c.supporting, ...c.contradicting].map((r) => r.id).join(', ')}`,
    ),
  ].join('\n');

  outputs.reporter = { output: conclusion, citations: claims.flatMap((c) => c.supporting.map((r) => r.id)) };

  return { durations, outputs, failAt: null, failReason: null, claims, overallConfidence, report };
}

/** Projects a stored run onto "now": steps complete one after another according to their durations. */
export function materializeRun(run: StoredRun, now: number = Date.now()): InvestigationRunDto {
  const { script } = run;
  let cursor = run.startedAtMs;
  let failed = false;
  let finishedAt: string | null = null;

  const steps: AgentStepDto[] = AGENT_ORDER.map((agent) => {
    if (failed) return { agent, status: 'pending', startedAt: null, finishedAt: null, output: null, citations: [] };
    const start = cursor;
    const end = start + script.durations[agent];
    cursor = end;
    if (now < start) return { agent, status: 'pending', startedAt: null, finishedAt: null, output: null, citations: [] };
    if (now < end)
      return { agent, status: 'running', startedAt: new Date(start).toISOString(), finishedAt: null, output: null, citations: [] };
    if (script.failAt === agent) {
      failed = true;
      finishedAt = new Date(end).toISOString();
      return {
        agent,
        status: 'failed',
        startedAt: new Date(start).toISOString(),
        finishedAt,
        output: script.failReason,
        citations: [],
      };
    }
    if (agent === 'reporter') finishedAt = new Date(end).toISOString();
    return {
      agent,
      status: 'completed',
      startedAt: new Date(start).toISOString(),
      finishedAt: new Date(end).toISOString(),
      ...script.outputs[agent],
    };
  });

  const status = failed
    ? 'failed'
    : steps.every((s) => s.status === 'completed')
      ? 'completed'
      : steps.some((s) => s.status !== 'pending')
        ? 'running'
        : 'queued';
  const done = status === 'completed';

  return {
    id: run.id,
    caseId: run.caseId,
    caseTitle: run.caseTitle,
    model: run.model,
    status,
    createdAt: new Date(run.startedAtMs).toISOString(),
    finishedAt,
    steps,
    claims: done ? script.claims : [],
    overallConfidence: done ? script.overallConfidence : null,
    report: done ? script.report : null,
  };
}
