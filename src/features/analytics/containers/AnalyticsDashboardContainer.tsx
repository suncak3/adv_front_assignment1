import { useState } from 'react';
import { formatDate, formatPercent, humanize } from '@/shared/lib/format';
import { AsyncView, Button, StatTile } from '@/shared/ui';
import { useAnalyticsSummary } from '../hooks/useAnalyticsSummary';
import { useChartTheme } from '../hooks/useChartTheme';
import { ChartCard } from '../ui/ChartCard';
import { ConfidenceTrend, HorizontalBars } from '../ui/charts';

const RANGES = [7, 30, 90] as const;

interface Props {
  /** Changing this value triggers a refetch - the page passes e.g. the number of finished runs. */
  refreshKey?: unknown;
}

export function AnalyticsDashboardContainer({ refreshKey }: Props) {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const { data, status, error, reload } = useAnalyticsSummary(days, refreshKey);
  const theme = useChartTheme();

  return (
    <div className="analytics">
      <div className="toolbar toolbar--end">
        <div className="segmented" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)}>
              {r} days
            </button>
          ))}
        </div>
        <Button size="sm" variant="secondary" onClick={reload} loading={status === 'loading'}>
          Refresh
        </Button>
      </div>

      <AsyncView status={status} error={error} isEmpty={!data} onRetry={reload} loadingLabel="Crunching analytics…">
        {data && (
          <>
            <div className="stat-row">
              <StatTile label="Cases" value={data.totals.cases} hint={`${data.totals.openCases} active`} />
              <StatTile label="Evidence items" value={data.totals.evidence} />
              <StatTile label="Agent runs" value={data.totals.runs} hint={`last ${days} days`} />
              <StatTile label="Avg. confidence" value={formatPercent(data.totals.avgConfidence)} hint="completed runs" />
            </div>
            <div className="grid grid--2">
              <ChartCard
                title="Conclusion confidence over time"
                subtitle="Overall confidence of each completed multi-agent run"
                table={{
                  columns: ['Date', 'Case', 'Confidence'],
                  rows: data.confidenceTrend.map((p) => [formatDate(p.date), p.caseTitle, formatPercent(p.confidence)]),
                }}
              >
                <ConfidenceTrend
                  theme={theme}
                  data={data.confidenceTrend.map((p) => ({ label: formatDate(p.date).slice(0, 6), value: p.confidence, caseTitle: p.caseTitle }))}
                />
              </ChartCard>
              <ChartCard
                title="Claim verdicts"
                subtitle="Verifier outcome for every claim in the period"
                table={{ columns: ['Verdict', 'Claims'], rows: data.verdicts.map((v) => [humanize(v.verdict), v.count]) }}
              >
                <HorizontalBars theme={theme} valueLabel="Claims" data={data.verdicts.map((v) => ({ label: humanize(v.verdict), value: v.count }))} />
              </ChartCard>
              <ChartCard
                title="Evidence by type"
                table={{ columns: ['Type', 'Items'], rows: data.evidenceByType.map((e) => [humanize(e.type), e.count]) }}
              >
                <HorizontalBars theme={theme} valueLabel="Items" data={data.evidenceByType.map((e) => ({ label: humanize(e.type), value: e.count }))} />
              </ChartCard>
              <ChartCard
                title="Average agent step duration"
                subtitle="Seconds per pipeline stage (verifier grows with verification depth)"
                table={{ columns: ['Agent', 'Seconds'], rows: data.agentDurations.map((a) => [humanize(a.agent), a.avgSeconds]) }}
              >
                <HorizontalBars
                  theme={theme}
                  valueLabel="Seconds"
                  format={(v) => `${v}s`}
                  data={data.agentDurations.map((a) => ({ label: humanize(a.agent), value: a.avgSeconds }))}
                />
              </ChartCard>
            </div>
          </>
        )}
      </AsyncView>
    </div>
  );
}
