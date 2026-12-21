import { generateArchive } from './archive';
import type { MockDb } from './db';
import { seedCases, seedEvidence } from './seed';

const db = { cases: seedCases, evidence: seedEvidence } as unknown as MockDb;
const NOW = Date.parse('2026-12-21T12:00:00.000Z');

describe('evidence archive generator', () => {
  it('returns exactly the requested number of items, live evidence first', () => {
    const archive = generateArchive(db, 2000, NOW);
    expect(archive.items).toHaveLength(2000);
    expect(archive.items.slice(0, seedEvidence.length).map((e) => e.id)).toEqual(seedEvidence.map((e) => e.id));
    expect(new Set(archive.items.map((e) => e.id)).size).toBe(2000);
  });

  it('is deterministic for the same size and time', () => {
    expect(generateArchive(db, 500, NOW)).toEqual(generateArchive(db, 500, NOW));
  });

  it('only references cases that are shipped with the archive', () => {
    const archive = generateArchive(db, 3000, NOW);
    const caseIds = new Set(archive.cases.map((c) => c.id));
    expect(archive.items.every((e) => caseIds.has(e.caseId))).toBe(true);
    expect(archive.items.every((e) => e.reliability >= 0 && e.reliability <= 1)).toBe(true);
  });
});
