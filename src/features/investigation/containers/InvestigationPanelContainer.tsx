import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { formatPercent } from '@/shared/lib/format';
import { AsyncView, Card, ConfidenceMeter, EmptyState } from '@/shared/ui';
import { useRunPolling } from '../hooks/useRunPolling';
import {
  fetchRuns,
  isRunActive,
  selectIsCaseStale,
  selectRunListState,
  selectRunsByCase,
  selectStartState,
  startRun,
} from '../model/investigationSlice';
import { AgentPipeline } from '../ui/AgentPipeline';
import { ClaimsTable } from '../ui/ClaimsTable';
import { RunHistory } from '../ui/RunHistory';
import { RunStatusBadge } from '../ui/RunStatusBadge';
import { StartRunControls } from '../ui/StartRunControls';

interface Props {
  caseId: string;
  /** Lets the hosting page react to citations (e.g. highlight evidence in a sibling panel). */
  onCitationClick?: (evidenceId: string) => void;
  canRun?: boolean;
}

export function InvestigationPanelContainer({ caseId, onCitationClick, canRun = true }: Props) {
  const dispatch = useAppDispatch();
  const runs = useAppSelector((s) => selectRunsByCase(s, caseId));
  const listState = useAppSelector((s) => selectRunListState(s, caseId));
  const startState = useAppSelector((s) => selectStartState(s, caseId));
  const stale = useAppSelector((s) => selectIsCaseStale(s, caseId));
  const [selectedId, setSelectedId] = useState<string | undefined>();

  useEffect(() => {
    dispatch(fetchRuns(caseId));
  }, [caseId, dispatch]);

  // follow the newest run unless the user picked an older one
  const selected = runs.find((r) => r.id === selectedId) ?? runs[0];
  const { run } = useRunPolling(selected?.id);
  const anyActive = runs.some(isRunActive);

  return (
    <Card
      title="Agent investigation"
      actions={
        <StartRunControls
          disabled={!canRun || anyActive}
          loading={startState.status === 'loading'}
          onStart={async (depth) => {
            const res = await dispatch(startRun({ caseId, depth }));
            if (startRun.fulfilled.match(res)) setSelectedId(res.payload.id);
          }}
        />
      }
    >
      {stale && !anyActive && (
        <p className="callout callout--warning">Evidence changed after the last run. Run the agents again to update the conclusion.</p>
      )}
      {startState.status === 'failed' && <p className="callout callout--error">{startState.error}</p>}

      <AsyncView
        status={listState.status}
        error={listState.error}
        isEmpty={runs.length === 0}
        emptyTitle="No investigation runs yet"
        emptyHint="Start the agents to analyse the evidence against the hypothesis."
        onRetry={() => dispatch(fetchRuns(caseId))}
      >
        {run && (
          <div className="investigation">
            <div className="investigation__main">
              <div className="run-header">
                <RunStatusBadge status={run.status} />
                <span className="run-header__model">{run.model}</span>
                {run.overallConfidence != null && (
                  <div className="run-header__confidence">
                    <span className="eyebrow">Overall confidence</span>
                    <ConfidenceMeter value={run.overallConfidence} />
                  </div>
                )}
              </div>
              <AgentPipeline steps={run.steps} onCitationClick={onCitationClick} />
              {run.status === 'completed' && (
                <>
                  <h3 className="section-title">Claims ({run.claims.length})</h3>
                  {run.claims.length ? (
                    <ClaimsTable claims={run.claims} onCitationClick={onCitationClick} />
                  ) : (
                    <EmptyState title="No claims could be drafted" />
                  )}
                  {run.report && (
                    <>
                      <h3 className="section-title">Report</h3>
                      <pre className="report">{run.report}</pre>
                    </>
                  )}
                </>
              )}
            </div>
            <aside className="investigation__aside">
              <h3 className="section-title">Run history</h3>
              <RunHistory runs={runs} selectedId={run.id} onSelect={setSelectedId} />
              <p className="muted small">
                Latest confidence: {formatPercent(runs.find((r) => r.status === 'completed')?.overallConfidence)}
              </p>
            </aside>
          </div>
        )}
      </AsyncView>
    </Card>
  );
}
