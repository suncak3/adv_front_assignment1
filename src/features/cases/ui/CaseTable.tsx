import { Link } from 'react-router-dom';
import type { CaseDto } from '@/shared/api/contracts';
import { formatPercent, formatRelative, humanize } from '@/shared/lib/format';
import { Badge } from '@/shared/ui';
import { priorityTone, statusTone } from './caseTones';

export function CaseTable({ cases, compact = false }: { cases: CaseDto[]; compact?: boolean }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Case</th>
            <th>Status</th>
            <th>Priority</th>
            {!compact && <th>Category</th>}
            {!compact && <th className="num">Evidence</th>}
            <th className="num">Last confidence</th>
            {!compact && <th className="num">Updated</th>}
          </tr>
        </thead>
        <tbody>
          {cases.map((c) => (
            <tr key={c.id}>
              <td>
                <Link to={`/cases/${c.id}`} className="table__link">
                  {c.title}
                </Link>
                <div className="table__sub">
                  <span className="mono">{c.id}</span> · {c.leadInvestigator}
                </div>
              </td>
              <td>
                <Badge tone={statusTone[c.status]}>{humanize(c.status)}</Badge>
              </td>
              <td>
                <Badge tone={priorityTone[c.priority]}>{humanize(c.priority)}</Badge>
              </td>
              {!compact && <td>{humanize(c.category)}</td>}
              {!compact && <td className="num">{c.evidenceCount}</td>}
              <td className="num">{formatPercent(c.lastConfidence)}</td>
              {!compact && <td className="num muted">{formatRelative(c.updatedAt)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
