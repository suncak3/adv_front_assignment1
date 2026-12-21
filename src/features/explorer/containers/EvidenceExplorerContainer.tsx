import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useInject } from '@/core/di';
import { useAsync } from '@/shared/hooks';
import { countRender, markPerf } from '@/shared/perf';
import { AsyncView, Button } from '@/shared/ui';
import { ExplorerApiToken } from '../api/explorerApi';
import { filterRows, joinCases, sortRows, summarize } from '../model/derive';
import { DATASET_SIZES, DEFAULT_DATASET_SIZE, DEFAULT_FILTERS, type ExplorerFilters, type SortKey, type SortState } from '../model/types';
import { EvidenceDetails } from '../ui/EvidenceDetails';
import { EvidenceGrid } from '../ui/EvidenceGrid';
import { ExplorerSummaryBar } from '../ui/ExplorerSummaryBar';
import { ExplorerToolbar } from '../ui/ExplorerToolbar';
import InsightsPanel from '../ui/InsightsPanel';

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
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [showInsights, setShowInsights] = useState(false);

  useEffect(() => {
    if (data) markPerf('dataReady');
  }, [data]);

  const rows = data ? sortRows(filterRows(joinCases(data.items, data.cases), filters, flagged), sort) : [];
  const summary = summarize(rows);
  const selected = rows.find((r) => r.id === selectedId) ?? null;

  const changeFilters = (patch: Partial<ExplorerFilters>) => setFilters({ ...filters, ...patch });
  const changeSort = (key: SortKey) =>
    setSort(sort.key === key ? { key, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'reliability' || key === 'collectedAt' ? 'desc' : 'asc' });
  const toggleFlag = (id: string) => {
    const next = new Set(flagged);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFlagged(next);
  };
  const changeSize = (n: number) => {
    setSelectedId(null);
    setParams({ size: String(n) });
  };

  return (
    <div className="explorer">
      <ExplorerToolbar filters={filters} size={size} onChange={changeFilters} onSizeChange={changeSize} />
      <AsyncView status={status} error={error} isEmpty={!data} onRetry={reload} loadingLabel="Loading evidence archive…">
        {data && (
          <>
            <div className="explorer__summary">
              <ExplorerSummaryBar summary={summary} datasetSize={data.items.length} />
              <Button size="sm" variant="secondary" aria-pressed={showInsights} onClick={() => setShowInsights(!showInsights)}>
                <BarChart3 size={14} /> {showInsights ? 'Hide insights' : 'Show insights'}
              </Button>
            </div>
            {showInsights && <InsightsPanel rows={rows} />}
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
