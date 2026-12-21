import { memo } from 'react';
import type { ExplorerRow, SortKey, SortState } from '../model/types';
import { EvidenceGridHeader } from './EvidenceGridHeader';
import { EvidenceGridRow } from './EvidenceGridRow';

interface Props {
  rows: ExplorerRow[];
  sort: SortState;
  selectedId: string | null;
  flagged: ReadonlySet<string>;
  onSort: (key: SortKey) => void;
  onSelect: (id: string) => void;
  onToggleFlag: (id: string) => void;
}

/** Data grid of evidence items: a sticky header and a scrollable body with every row in the DOM. */
export const EvidenceGrid = memo(function EvidenceGrid({ rows, sort, selectedId, flagged, onSort, onSelect, onToggleFlag }: Props) {
  return (
    <div className="egrid" role="grid" aria-rowcount={rows.length + 1}>
      <EvidenceGridHeader sort={sort} onSort={onSort} />
      <div className="egrid__body" data-testid="egrid-body">
        {rows.map((row) => (
          <EvidenceGridRow
            key={row.id}
            row={row}
            selected={row.id === selectedId}
            flagged={flagged.has(row.id)}
            onSelect={onSelect}
            onToggleFlag={onToggleFlag}
          />
        ))}
      </div>
    </div>
  );
});
