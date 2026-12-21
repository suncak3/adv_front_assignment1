import { memo } from 'react';
import { formatPercent } from '@/shared/lib/format';
import { countRender } from '@/shared/perf';
import { StatTile } from '@/shared/ui';
import type { ExplorerSummary } from '../model/types';

const share = (part: number, total: number) => (total ? formatPercent(part / total) : '-');

export const ExplorerSummaryBar = /* @__PURE__ */ memo(function ExplorerSummaryBar({ summary, datasetSize }: { summary: ExplorerSummary; datasetSize: number }) {
  countRender('ExplorerSummaryBar');
  return (
    <div className="stat-row">
      <StatTile label="Matching items" value={summary.total.toLocaleString('en-US')} hint={`of ${datasetSize.toLocaleString('en-US')} in archive`} />
      <StatTile label="Cases covered" value={summary.cases} hint="distinct investigations" />
      <StatTile
        label="Supports hypothesis"
        value={share(summary.supports, summary.total)}
        hint={`${share(summary.contradicts, summary.total)} contradict · ${share(summary.neutral, summary.total)} neutral`}
      />
      <StatTile label="Avg. reliability" value={formatPercent(summary.avgReliability)} hint="of matching items" />
    </div>
  );
});
