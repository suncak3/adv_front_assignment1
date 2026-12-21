import type { ArchiveCaseDto, EvidenceDto } from '@/shared/api/contracts';
import type { ExplorerFilters, ExplorerRow, ExplorerSummary, SortState } from './types';

/** Attaches the case title and status to every evidence item. */
export function joinCases(items: EvidenceDto[], cases: ArchiveCaseDto[]): ExplorerRow[] {
  return items.map((item) => {
    const c = cases.find((x) => x.id === item.caseId);
    return { ...item, caseTitle: c?.title ?? 'Unknown case', caseStatus: c?.status ?? null };
  });
}

export function filterRows(rows: ExplorerRow[], filters: ExplorerFilters, flagged: Set<string>): ExplorerRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter((r) => {
    if (filters.type !== 'all' && r.type !== filters.type) return false;
    if (filters.stance !== 'all' && r.stance !== filters.stance) return false;
    if (r.reliability < filters.minReliability) return false;
    if (filters.flaggedOnly && !flagged.has(r.id)) return false;
    if (!q) return true;
    return (
      r.title.toLowerCase().includes(q) ||
      r.source.toLowerCase().includes(q) ||
      r.excerpt.toLowerCase().includes(q) ||
      r.topic.toLowerCase().includes(q) ||
      r.caseTitle.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q)
    );
  });
}

export function sortRows(rows: ExplorerRow[], sort: SortState): ExplorerRow[] {
  const sign = sort.dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    switch (sort.key) {
      case 'reliability':
        return (a.reliability - b.reliability) * sign;
      case 'collectedAt':
        return (new Date(a.collectedAt).getTime() - new Date(b.collectedAt).getTime()) * sign;
      default:
        return a[sort.key].localeCompare(b[sort.key]) * sign;
    }
  });
}

export function summarize(rows: ExplorerRow[]): ExplorerSummary {
  const supports = rows.filter((r) => r.stance === 'supports').length;
  const contradicts = rows.filter((r) => r.stance === 'contradicts').length;
  const neutral = rows.filter((r) => r.stance === 'neutral').length;
  const avgReliability = rows.length ? rows.reduce((sum, r) => sum + r.reliability, 0) / rows.length : null;
  const cases = new Set(rows.map((r) => r.caseId)).size;
  return { total: rows.length, supports, contradicts, neutral, avgReliability, cases };
}
