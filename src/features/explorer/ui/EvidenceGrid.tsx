import { memo } from 'react';
import { List, type RowComponentProps } from 'react-window';
import type { ExplorerRow, SortKey, SortState } from '../model/types';
import { EvidenceGridHeader } from './EvidenceGridHeader';
import { EvidenceGridRow } from './EvidenceGridRow';

/** Must match --egrid-row in global.css: react-window positions rows by this height. */
const ROW_HEIGHT = 56;
const OVERSCAN = 6;

interface RowData {
  rows: ExplorerRow[];
  selectedId: string | null;
  flagged: ReadonlySet<string>;
  onSelect: (id: string) => void;
  onToggleFlag: (id: string) => void;
}

/**
 * Adapter between react-window and the memoised row. react-window hands out a new `style`
 * object on every render, so it goes on this light wrapper; the row itself gets only
 * props that change when its own data changes, and React.memo can skip it.
 */
function VirtualRow({ index, style, rows, selectedId, flagged, onSelect, onToggleFlag }: RowComponentProps<RowData>) {
  const row = rows[index];
  return (
    <div style={style} role="presentation">
      <EvidenceGridRow row={row} selected={row.id === selectedId} flagged={flagged.has(row.id)} onSelect={onSelect} onToggleFlag={onToggleFlag} />
    </div>
  );
}

/** Key rows by evidence id, so a row keeps its component instance when sorting or filtering moves it. */
const rowKey = (index: number, { rows }: RowData) => rows[index].id;

interface Props extends RowData {
  sort: SortState;
  onSort: (key: SortKey) => void;
}

/**
 * Virtualised data grid: only the rows inside the viewport (plus a few overscan rows)
 * are mounted, so the DOM holds ~20 rows whether the archive has 2,000 or 10,000 items.
 */
export const EvidenceGrid = /* @__PURE__ */ memo(function EvidenceGrid({ rows, sort, selectedId, flagged, onSort, onSelect, onToggleFlag }: Props) {
  return (
    <div className="egrid" role="grid" aria-rowcount={rows.length + 1}>
      <EvidenceGridHeader sort={sort} onSort={onSort} />
      <List
        className="egrid__body"
        data-testid="egrid-body"
        role="rowgroup"
        rowComponent={VirtualRow}
        rowCount={rows.length}
        rowHeight={ROW_HEIGHT}
        rowKey={rowKey}
        rowProps={{ rows, selectedId, flagged, onSelect, onToggleFlag }}
        overscanCount={OVERSCAN}
      />
    </div>
  );
});
