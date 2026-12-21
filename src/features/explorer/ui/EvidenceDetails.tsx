import { memo } from 'react';
import { Link } from 'react-router-dom';
import { formatDateTime, humanize } from '@/shared/lib/format';
import { countRender } from '@/shared/perf';
import { Badge, ConfidenceMeter } from '@/shared/ui';
import type { ExplorerRow } from '../model/types';

/** Side panel with the full record of the selected evidence item. */
export const EvidenceDetails = /* @__PURE__ */ memo(function EvidenceDetails({
  row,
  flagged,
  onToggleFlag,
}: {
  row: ExplorerRow | null;
  flagged: boolean;
  onToggleFlag: (id: string) => void;
}) {
  countRender('EvidenceDetails');
  if (!row) {
    return (
      <aside className="card explorer-details explorer-details--empty">
        <p className="muted small">Select a row to read the full record.</p>
      </aside>
    );
  }
  const isLiveCase = !row.caseId.startsWith('ac_');
  return (
    <aside className="card explorer-details" aria-label="Evidence details">
      <header className="card__header">
        <span className="mono small muted">{row.id}</span>
        <button type="button" className="btn btn--sm btn--secondary" onClick={() => onToggleFlag(row.id)}>
          {flagged ? 'Unflag' : 'Flag'}
        </button>
      </header>
      <div className="card__body explorer-details__body">
        <h3 className="explorer-details__title">{row.title}</h3>
        <div className="explorer-details__badges">
          <Badge>{humanize(row.type)}</Badge>
          <Badge tone={row.stance === 'supports' ? 'success' : row.stance === 'contradicts' ? 'danger' : 'neutral'}>{humanize(row.stance)}</Badge>
        </div>
        <blockquote className="explorer-details__excerpt">{row.excerpt}</blockquote>
        <dl className="explorer-details__meta">
          <dt>Reliability</dt>
          <dd>
            <ConfidenceMeter value={row.reliability} label="Reliability" />
          </dd>
          <dt>Topic</dt>
          <dd>{row.topic}</dd>
          <dt>Source</dt>
          <dd>{row.source}</dd>
          <dt>Collected</dt>
          <dd className="mono">{formatDateTime(row.collectedAt)}</dd>
          <dt>Case</dt>
          <dd>
            {isLiveCase ? <Link to={`/cases/${row.caseId}`}>{row.caseTitle}</Link> : row.caseTitle}
            {row.caseStatus && <span className="muted small"> · {humanize(row.caseStatus)}</span>}
          </dd>
        </dl>
      </div>
    </aside>
  );
});
