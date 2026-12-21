import { memo } from 'react';
import { Search } from 'lucide-react';
import type { EvidenceStance, EvidenceType } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';
import { countRender } from '@/shared/perf';
import { DATASET_SIZES, type ExplorerFilters } from '../model/types';

const TYPES: EvidenceType[] = ['document', 'log', 'testimony', 'transaction', 'media'];
const STANCES: EvidenceStance[] = ['supports', 'contradicts', 'neutral'];

interface Props {
  filters: ExplorerFilters;
  size: number;
  onChange: (patch: Partial<ExplorerFilters>) => void;
  onSizeChange: (size: number) => void;
}

export const ExplorerToolbar = /* @__PURE__ */ memo(function ExplorerToolbar({ filters, size, onChange, onSizeChange }: Props) {
  countRender('ExplorerToolbar');
  return (
    <div className="toolbar explorer-toolbar">
      <label className="search">
        <Search size={15} aria-hidden />
        <input
          type="search"
          placeholder="Search title, source, excerpt, topic or case"
          aria-label="Search evidence"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </label>
      <select aria-label="Evidence type" value={filters.type} onChange={(e) => onChange({ type: e.target.value as ExplorerFilters['type'] })}>
        <option value="all">All types</option>
        {TYPES.map((t) => (
          <option key={t} value={t}>
            {humanize(t)}
          </option>
        ))}
      </select>
      <div className="segmented segmented--sm" role="group" aria-label="Stance">
        <button type="button" aria-pressed={filters.stance === 'all'} onClick={() => onChange({ stance: 'all' })}>
          Any stance
        </button>
        {STANCES.map((s) => (
          <button key={s} type="button" aria-pressed={filters.stance === s} onClick={() => onChange({ stance: s })}>
            {humanize(s)}
          </button>
        ))}
      </div>
      <label className="explorer-toolbar__range">
        <span className="eyebrow">Reliability ≥ {Math.round(filters.minReliability * 100)}%</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={filters.minReliability}
          aria-label="Minimum reliability"
          onChange={(e) => onChange({ minReliability: Number(e.target.value) })}
        />
      </label>
      <label className="explorer-toolbar__check">
        <input type="checkbox" checked={filters.flaggedOnly} onChange={(e) => onChange({ flaggedOnly: e.target.checked })} />
        Flagged only
      </label>
      <span className="toolbar__spacer" />
      <div className="segmented segmented--sm" role="group" aria-label="Dataset size">
        {DATASET_SIZES.map((n) => (
          <button key={n} type="button" aria-pressed={size === n} onClick={() => onSizeChange(n)}>
            {n / 1000}k
          </button>
        ))}
      </div>
    </div>
  );
});
