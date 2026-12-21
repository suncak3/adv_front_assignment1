import type { ArchiveCaseDto, EvidenceDto } from '@/shared/api/contracts';
import { filterRows, joinCases, sortRows, summarize } from './derive';
import { DEFAULT_FILTERS } from './types';

const cases: ArchiveCaseDto[] = [
  { id: 'c_1', title: 'Procurement kickbacks', status: 'open', category: 'financial_fraud', priority: 'high' },
  { id: 'c_2', title: 'Phishing campaign', status: 'closed', category: 'cyber_incident', priority: 'low' },
];

const item = (id: string, patch: Partial<EvidenceDto>): EvidenceDto => ({
  id,
  caseId: 'c_1',
  title: `Item ${id}`,
  type: 'document',
  source: 'ERP export',
  excerpt: 'Plain text',
  reliability: 0.5,
  stance: 'supports',
  topic: 'Contract steering',
  collectedAt: '2026-01-01T00:00:00.000Z',
  ...patch,
});

const items = [
  item('e_1', { title: 'Invoice register', reliability: 0.9, collectedAt: '2026-03-01T00:00:00.000Z' }),
  item('e_2', { caseId: 'c_2', type: 'log', stance: 'contradicts', reliability: 0.2, collectedAt: '2026-01-15T00:00:00.000Z' }),
  item('e_3', { caseId: 'missing', stance: 'neutral', title: 'Bank statement', reliability: 0.6 }),
];
const rows = joinCases(items, cases);

describe('explorer data pipeline', () => {
  it('joins every item with its case and precomputes search text and timestamp', () => {
    expect(rows.map((r) => r.caseTitle)).toEqual(['Procurement kickbacks', 'Phishing campaign', 'Unknown case']);
    expect(rows[1].caseStatus).toBe('closed');
    expect(rows[2].caseStatus).toBeNull();
    expect(rows[0].collectedAtMs).toBe(Date.parse('2026-03-01T00:00:00.000Z'));
    expect(rows[0].searchText).toContain('invoice register');
    expect(rows[0].searchText).toContain('procurement kickbacks');
  });

  it('returns the same array when no filter is active', () => {
    expect(filterRows(rows, DEFAULT_FILTERS, null)).toBe(rows);
  });

  it('filters by case-insensitive search across fields, including the case title', () => {
    expect(filterRows(rows, { ...DEFAULT_FILTERS, search: 'INVOICE' }, null).map((r) => r.id)).toEqual(['e_1']);
    expect(filterRows(rows, { ...DEFAULT_FILTERS, search: 'phishing' }, null).map((r) => r.id)).toEqual(['e_2']);
  });

  it('combines type, stance, reliability and flagged filters', () => {
    expect(filterRows(rows, { ...DEFAULT_FILTERS, type: 'log' }, null).map((r) => r.id)).toEqual(['e_2']);
    expect(filterRows(rows, { ...DEFAULT_FILTERS, stance: 'neutral' }, null).map((r) => r.id)).toEqual(['e_3']);
    expect(filterRows(rows, { ...DEFAULT_FILTERS, minReliability: 0.55 }, null).map((r) => r.id)).toEqual(['e_1', 'e_3']);
    expect(filterRows(rows, { ...DEFAULT_FILTERS, flaggedOnly: true }, new Set(['e_3'])).map((r) => r.id)).toEqual(['e_3']);
  });

  it('sorts by number, date and text without mutating the input', () => {
    const before = rows.map((r) => r.id);
    expect(sortRows(rows, { key: 'reliability', dir: 'desc' }).map((r) => r.id)).toEqual(['e_1', 'e_3', 'e_2']);
    expect(sortRows(rows, { key: 'collectedAt', dir: 'asc' }).map((r) => r.id)).toEqual(['e_3', 'e_2', 'e_1']);
    expect(sortRows(rows, { key: 'title', dir: 'asc' }).map((r) => r.id)).toEqual(['e_3', 'e_1', 'e_2']);
    expect(rows.map((r) => r.id)).toEqual(before);
  });

  it('summarises stance shares, reliability and case coverage', () => {
    expect(summarize(rows)).toEqual({ total: 3, supports: 1, contradicts: 1, neutral: 1, avgReliability: (0.9 + 0.2 + 0.6) / 3, cases: 3 });
    expect(summarize([]).avgReliability).toBeNull();
  });
});
