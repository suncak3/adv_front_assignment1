import { memo } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { countRender } from '@/shared/perf';
import type { SortKey, SortState } from '../model/types';

const COLUMNS: Array<{ key: SortKey | null; label: string; num?: boolean }> = [
  { key: null, label: '' },
  { key: 'title', label: 'Evidence' },
  { key: 'caseTitle', label: 'Case' },
  { key: 'type', label: 'Type' },
  { key: 'stance', label: 'Stance' },
  { key: null, label: 'Topic' },
  { key: 'reliability', label: 'Reliability' },
  { key: 'collectedAt', label: 'Collected', num: true },
];

export const EvidenceGridHeader = /* @__PURE__ */ memo(function EvidenceGridHeader({ sort, onSort }: { sort: SortState; onSort: (key: SortKey) => void }) {
  countRender('EvidenceGridHeader');
  return (
    <div role="row" className="egrid__row egrid__row--head">
      {COLUMNS.map(({ key, label, num }, i) => {
        if (!key) {
          return (
            <div key={i} role="columnheader" className="egrid__cell egrid__head">
              {label}
            </div>
          );
        }
        const active = sort.key === key;
        return (
          <div
            key={key}
            role="columnheader"
            aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
            className={`egrid__cell egrid__head${num ? ' egrid__cell--num' : ''}`}
          >
            <button type="button" className={`egrid__sort${active ? ' egrid__sort--active' : ''}`} onClick={() => onSort(key)}>
              {label}
              {active && (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
            </button>
          </div>
        );
      })}
    </div>
  );
});
