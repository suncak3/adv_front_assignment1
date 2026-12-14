import type { InvestigationRunDto } from '@/shared/api/contracts';
import { cx } from '@/shared/lib/cx';
import { formatDateTime, formatPercent } from '@/shared/lib/format';
import { RunStatusBadge } from './RunStatusBadge';

interface Props {
  runs: InvestigationRunDto[];
  selectedId?: string;
  onSelect: (id: string) => void;
}

export function RunHistory({ runs, selectedId, onSelect }: Props) {
  return (
    <ul className="run-history">
      {runs.map((r) => (
        <li key={r.id}>
          <button
            type="button"
            className={cx('run-history__item', r.id === selectedId && 'run-history__item--active')}
            onClick={() => onSelect(r.id)}
          >
            <span>{formatDateTime(r.createdAt)}</span>
            <RunStatusBadge status={r.status} />
            <span className="num">{formatPercent(r.overallConfidence)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
