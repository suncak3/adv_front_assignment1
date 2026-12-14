import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { usePolling } from '@/shared/hooks';
import { formatDateTime, formatPercent } from '@/shared/lib/format';
import { AsyncView, Card } from '@/shared/ui';
import { AGENTS } from '../model/agents';
import { fetchRuns, isRunActive, selectAllRuns, selectRunListState } from '../model/investigationSlice';
import { RunStatusBadge } from '../ui/RunStatusBadge';

export function RunsOverviewContainer() {
  const dispatch = useAppDispatch();
  const runs = useAppSelector(selectAllRuns);
  const list = useAppSelector((s) => selectRunListState(s));

  useEffect(() => {
    dispatch(fetchRuns(undefined));
  }, [dispatch]);
  usePolling(() => dispatch(fetchRuns(undefined)), 2000, runs.some(isRunActive));

  return (
    <div className="grid grid--2-1">
      <Card title="All investigation runs" padded={false}>
        <AsyncView status={list.status} error={list.error} isEmpty={runs.length === 0} onRetry={() => dispatch(fetchRuns(undefined))}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Started</th>
                  <th>Status</th>
                  <th className="num">Claims</th>
                  <th className="num">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link className="table__link" to={`/cases/${r.caseId}`}>
                        {r.caseTitle}
                      </Link>
                    </td>
                    <td className="num muted" style={{ textAlign: 'left' }}>
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td>
                      <RunStatusBadge status={r.status} />
                    </td>
                    <td className="num">{r.claims.length || '-'}</td>
                    <td className="num">{formatPercent(r.overallConfidence)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AsyncView>
      </Card>
      <Card title="Agent roster">
        <ol className="roster">
          {AGENTS.map((a, i) => (
            <li key={a.role}>
              <span className="roster__index">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <strong>{a.name}</strong>
                <p className="muted small">{a.responsibility}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
