import { memo, type CSSProperties } from 'react';
import { Star } from 'lucide-react';
import { formatDate, humanize } from '@/shared/lib/format';
import { countRender } from '@/shared/perf';
import { Badge, ConfidenceMeter, type BadgeTone } from '@/shared/ui';
import type { ExplorerRow } from '../model/types';

const stanceTone: Record<ExplorerRow['stance'], BadgeTone> = { supports: 'success', contradicts: 'danger', neutral: 'neutral' };

interface Props {
  row: ExplorerRow;
  selected: boolean;
  flagged: boolean;
  /** stable callbacks that receive the row id, so they can be shared by every row */
  onSelect: (id: string) => void;
  onToggleFlag: (id: string) => void;
  style?: CSSProperties;
}

/**
 * One grid row. Memoised: it re-renders only when its own row object, selection or flag
 * state changes - not when the user types, sorts or selects another row.
 */
export const EvidenceGridRow = /* @__PURE__ */ memo(function EvidenceGridRow({ row, selected, flagged, onSelect, onToggleFlag, style }: Props) {
  countRender('EvidenceGridRow');
  return (
    <div
      role="row"
      aria-selected={selected}
      className={`egrid__row${selected ? ' egrid__row--selected' : ''}`}
      style={style}
      data-row-id={row.id}
      onClick={() => onSelect(row.id)}
    >
      <div role="gridcell" className="egrid__cell egrid__cell--flag">
        <button
          type="button"
          className={`egrid__flag${flagged ? ' egrid__flag--on' : ''}`}
          aria-pressed={flagged}
          aria-label={flagged ? `Unflag ${row.title}` : `Flag ${row.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFlag(row.id);
          }}
        >
          <Star size={14} strokeWidth={1.75} fill={flagged ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div role="gridcell" className="egrid__cell">
        <div className="egrid__title">{row.title}</div>
        <div className="egrid__sub">
          <span className="mono">{row.id}</span> · {row.source}
        </div>
      </div>
      <div role="gridcell" className="egrid__cell">
        <div className="egrid__title egrid__title--plain">{row.caseTitle}</div>
        <div className="egrid__sub mono">{row.caseId}</div>
      </div>
      <div role="gridcell" className="egrid__cell">
        <Badge>{humanize(row.type)}</Badge>
      </div>
      <div role="gridcell" className="egrid__cell">
        <Badge tone={stanceTone[row.stance]}>{humanize(row.stance)}</Badge>
      </div>
      <div role="gridcell" className="egrid__cell egrid__cell--clip">
        {row.topic}
      </div>
      <div role="gridcell" className="egrid__cell">
        <ConfidenceMeter value={row.reliability} label="Reliability" />
      </div>
      <div role="gridcell" className="egrid__cell egrid__cell--num mono">
        {formatDate(row.collectedAt)}
      </div>
    </div>
  );
});
