import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useInject } from '@/core/di';
import { useAsync } from '@/shared/hooks';
import { countRender, markPerf } from '@/shared/perf';
import { AsyncView, Button, LoadingState } from '@/shared/ui';
import { ExplorerApiToken } from '../api/explorerApi';
import { filterRows, joinCases, sortRows, summarize } from '../model/derive';
import { DATASET_SIZES, DEFAULT_DATASET_SIZE, DEFAULT_FILTERS, type ExplorerFilters, type SortKey, type SortState } from '../model/types';
import { EvidenceDetails } from '../ui/EvidenceDetails';
import { EvidenceGrid } from '../ui/EvidenceGrid';
import { ExplorerSummaryBar } from '../ui/ExplorerSummaryBar';
import { ExplorerToolbar } from '../ui/ExplorerToolbar';

// Component-level code splitting: the charts (and recharts, ~100 kB gzip) are only
// downloaded when the user opens the insights panel, not with the explorer page.
const loadInsights = () => import('../ui/InsightsPanel');
// PURE: the app shell imports this feature's barrel for its DI token only; without the
// annotation Rollup must keep this top-level call, and with it the whole explorer, in the entry chunk.
const InsightsPanel = /* @__PURE__ */ lazy(loadInsights);
/** Starts the chunk download on hover/focus, so it is usually ready by the time of the click. */
const preloadInsights = () => void loadInsights();

const EMPTY: never[] = [];

function readSize(raw: string | null): number {
  const n = Number(raw);
  return (DATASET_SIZES as readonly number[]).includes(n) ? n : DEFAULT_DATASET_SIZE;
}

/** Organisation-wide evidence explorer: search, filter, sort and inspect thousands of evidence items. */
export function EvidenceExplorerContainer() {
  countRender('EvidenceExplorerContainer');
  const api = useInject(ExplorerApiToken);
  const [params, setParams] = useSearchParams();
  const size = readSize(params.get('size'));
  const { data, status, error, reload } = useAsync(() => api.getArchive(size), [api, size]);

  const [filters, setFilters] = useState<ExplorerFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortState>({ key: 'collectedAt', dir: 'desc' });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flagged, setFlagged] = useState<ReadonlySet<string>>(() => new Set());
  const [showInsights, setShowInsights] = useState(false);

  useEffect(() => {
    if (data) markPerf('dataReady');
  }, [data]);

  // The input shows every keystroke immediately; the expensive grid update runs with the
  // deferred value at lower priority and is abandoned if the user keeps typing.
  const deferredFilters = useDeferredValue(filters);

  /* ---- derived data: every step recomputes only when its own inputs change ---- */
  const joined = useMemo(() => (data ? joinCases(data.items, data.cases) : EMPTY), [data]);
  // flags matter for filtering only in "flagged only" mode - otherwise flagging must not re-filter
  const flagFilter = deferredFilters.flaggedOnly ? flagged : null;
  const filtered = useMemo(() => filterRows(joined, deferredFilters, flagFilter), [joined, deferredFilters, flagFilter]);
  const rows = useMemo(() => sortRows(filtered, sort), [filtered, sort]);
  const summary = useMemo(() => summarize(filtered), [filtered]);
  const byId = useMemo(() => new Map(joined.map((r) => [r.id, r])), [joined]);
  const selected = selectedId ? (byId.get(selectedId) ?? null) : null;

  /* ---- stable callbacks: memoised children keep the same props between renders ---- */
  const changeFilters = useCallback((patch: Partial<ExplorerFilters>) => setFilters((f) => ({ ...f, ...patch })), []);
  const changeSort = useCallback(
    (key: SortKey) =>
      setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'reliability' || key === 'collectedAt' ? 'desc' : 'asc' })),
    [],
  );
  const toggleFlag = useCallback(
    (id: string) =>
      setFlagged((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [],
  );
  const changeSize = useCallback(
    (n: number) => {
      setSelectedId(null);
      setParams({ size: String(n) });
    },
    [setParams],
  );
  const toggleInsights = useCallback(() => setShowInsights((v) => !v), []);

  return (
    <div className="explorer">
      <ExplorerToolbar filters={filters} size={size} onChange={changeFilters} onSizeChange={changeSize} />
      <AsyncView status={status} error={error} isEmpty={!data} onRetry={reload} loadingLabel="Loading evidence archive…">
        {data && (
          <>
            <div className="explorer__summary">
              <ExplorerSummaryBar summary={summary} datasetSize={data.items.length} />
              <Button
                size="sm"
                variant="secondary"
                aria-pressed={showInsights}
                onClick={toggleInsights}
                onPointerEnter={preloadInsights}
                onFocus={preloadInsights}
              >
                <BarChart3 size={14} /> {showInsights ? 'Hide insights' : 'Show insights'}
              </Button>
            </div>
            {showInsights && (
              <Suspense fallback={<LoadingState label="Loading charts…" />}>
                <InsightsPanel rows={filtered} />
              </Suspense>
            )}
            <div className="explorer__body">
              <EvidenceGrid
                rows={rows}
                sort={sort}
                selectedId={selectedId}
                flagged={flagged}
                onSort={changeSort}
                onSelect={setSelectedId}
                onToggleFlag={toggleFlag}
              />
              <EvidenceDetails row={selected} flagged={selected ? flagged.has(selected.id) : false} onToggleFlag={toggleFlag} />
            </div>
          </>
        )}
      </AsyncView>
    </div>
  );
}
