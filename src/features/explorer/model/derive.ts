import type { ArchiveCaseDto, EvidenceDto } from '@/shared/api/contracts';
import type { ExplorerFilters, ExplorerRow, ExplorerSummary, SortState } from './types';

/**
 * Pure data pipeline of the explorer: join -> filter -> sort -> summarise.
 * Each step is memoised separately by the container, so a change only re-runs
 * the steps that depend on it (e.g. sorting never re-joins or re-filters).
 */

/**
 * Attaches the case to every evidence item. Uses a Map index (O(n + m)) instead of
 * `cases.find` per item (O(n·m)), and precomputes what filtering and sorting need:
 * a lower-cased search string and a numeric timestamp.
 */
export function joinCases(items: EvidenceDto[], cases: ArchiveCaseDto[]): ExplorerRow[] {
  const byId = new Map(cases.map((c) => [c.id, c]));
  return items.map((item) => {
    const c = byId.get(item.caseId);
    const caseTitle = c?.title ?? 'Unknown case';
    return {
      ...item,
      caseTitle,
      caseStatus: c?.status ?? null,
      collectedAtMs: Date.parse(item.collectedAt),
      searchText: `${item.title}\n${item.source}\n${item.excerpt}\n${item.topic}\n${caseTitle}\n${item.id}`.toLowerCase(),
    };
  });
}

/** `flagged` is only consulted when the "flagged only" filter is on. */
export function filterRows(rows: ExplorerRow[], filters: ExplorerFilters, flagged: ReadonlySet<string> | null): ExplorerRow[] {
  const q = filters.search.trim().toLowerCase();
  const { type, stance, minReliability, flaggedOnly } = filters;
  if (!q && type === 'all' && stance === 'all' && minReliability === 0 && !flaggedOnly) return rows;
  return rows.filter(
    (r) =>
      (type === 'all' || r.type === type) &&
      (stance === 'all' || r.stance === stance) &&
      r.reliability >= minReliability &&
      (!flaggedOnly || !!flagged?.has(r.id)) &&
      (!q || r.searchText.includes(q)),
  );
}

// One collator for all comparisons: String#localeCompare builds locale data on every call.
const collator = new Intl.Collator('en', { sensitivity: 'base' });

export function sortRows(rows: ExplorerRow[], sort: SortState): ExplorerRow[] {
  const sign = sort.dir === 'asc' ? 1 : -1;
  const key = sort.key;
  const compare =
    key === 'reliability'
      ? (a: ExplorerRow, b: ExplorerRow) => (a.reliability - b.reliability) * sign
      : key === 'collectedAt'
        ? (a: ExplorerRow, b: ExplorerRow) => (a.collectedAtMs - b.collectedAtMs) * sign
        : (a: ExplorerRow, b: ExplorerRow) => collator.compare(a[key], b[key]) * sign;
  return [...rows].sort(compare);
}

/** Single pass over the rows instead of one filter() per statistic. */
export function summarize(rows: ExplorerRow[]): ExplorerSummary {
  let supports = 0;
  let contradicts = 0;
  let reliability = 0;
  const cases = new Set<string>();
  for (const r of rows) {
    if (r.stance === 'supports') supports++;
    else if (r.stance === 'contradicts') contradicts++;
    reliability += r.reliability;
    cases.add(r.caseId);
  }
  return {
    total: rows.length,
    supports,
    contradicts,
    neutral: rows.length - supports - contradicts,
    avgReliability: rows.length ? reliability / rows.length : null,
    cases: cases.size,
  };
}
