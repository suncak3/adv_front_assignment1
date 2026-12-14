import type { CaseDto, EvidenceDto } from '@/shared/api/contracts';
import { buildRunScript, materializeRun, scoreClaim, type StoredRun } from './agentEngine';

const ev = (id: string, stance: EvidenceDto['stance'], reliability: number, topic = 'T'): EvidenceDto => ({
  id,
  caseId: 'c',
  title: id,
  type: 'document',
  source: 's',
  excerpt: '',
  reliability,
  stance,
  topic,
  collectedAt: new Date().toISOString(),
});

const caseDto = { id: 'c', title: 'Case', hypothesis: 'H' } as CaseDto;

describe('scoreClaim', () => {
  it('supports a claim corroborated by several reliable sources', () => {
    const r = scoreClaim([ev('a', 'supports', 0.9), ev('b', 'supports', 0.8)], [], 2);
    expect(r.verdict).toBe('supported');
    expect(r.confidence).toBeGreaterThanOrEqual(0.7);
  });

  it('caps single-source claims (corroboration rule), stricter with more verification rounds', () => {
    const shallow = scoreClaim([ev('a', 'supports', 1)], [], 1);
    const deep = scoreClaim([ev('a', 'supports', 1)], [], 3);
    expect(shallow.confidence).toBeLessThanOrEqual(0.7);
    expect(deep.confidence).toBeLessThan(shallow.confidence);
  });

  it('marks conflicting evidence as contested', () => {
    const r = scoreClaim([ev('a', 'supports', 0.6)], [ev('b', 'contradicts', 0.9)], 2);
    expect(r.verdict).toBe('contested');
  });
});

describe('buildRunScript / materializeRun', () => {
  it('fails at the collector when the case has no evidence', () => {
    const script = buildRunScript(caseDto, [], 2);
    const run: StoredRun = { id: 'r', caseId: 'c', caseTitle: 'Case', model: 'm', startedAtMs: 0, script };
    const dto = materializeRun(run, 1e9);
    expect(dto.status).toBe('failed');
    expect(dto.steps.find((s) => s.agent === 'collector')?.status).toBe('failed');
    expect(dto.steps.find((s) => s.agent === 'analyst')?.status).toBe('pending');
  });

  it('progresses agent by agent and exposes claims only when completed', () => {
    const evidence = [ev('a', 'supports', 0.9, 'X'), ev('b', 'supports', 0.85, 'X'), ev('c', 'contradicts', 0.5, 'Y')];
    const script = buildRunScript(caseDto, evidence, 1);
    const run: StoredRun = { id: 'r', caseId: 'c', caseTitle: 'Case', model: 'm', startedAtMs: 0, script };

    const early = materializeRun(run, script.durations.planner + 10);
    expect(early.status).toBe('running');
    expect(early.steps.map((s) => s.status)).toEqual(['completed', 'running', 'pending', 'pending', 'pending']);
    expect(early.claims).toHaveLength(0);

    const done = materializeRun(run, 1e9);
    expect(done.status).toBe('completed');
    expect(done.claims.map((c) => c.topic)).toEqual(['X', 'Y']);
    expect(done.claims[0].supporting.map((r) => r.id)).toEqual(['a', 'b']);
    expect(done.overallConfidence).not.toBeNull();
    expect(done.report).toContain('Conclusion:');
  });
});
