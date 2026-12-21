import { memo, useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { EvidenceType } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';
import { countRender } from '@/shared/perf';
import { Card } from '@/shared/ui';
import type { ExplorerRow } from '../model/types';

const TYPES: EvidenceType[] = ['document', 'log', 'testimony', 'transaction', 'media'];
const tick = { fontSize: 11, fontFamily: 'JetBrains Mono Variable, monospace' };

function readTheme() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    good: v('--good', '#1f7a3a'),
    critical: v('--critical', '#b42318'),
    neutral: v('--text-tertiary', '#8a929d'),
    series: v('--series-1', '#257de0'),
    grid: v('--chart-grid', '#e4e7eb'),
    axis: v('--text-secondary', '#5b6470'),
    surface: v('--surface-1', '#ffffff'),
    text: v('--text-primary', '#14181f'),
  };
}

/** Charts over the currently matching rows: stance mix per evidence type and the reliability histogram. */
/** Both chart datasets in a single pass over the rows. */
function aggregate(rows: ExplorerRow[]) {
  const byType = new Map(TYPES.map((t) => [t, { label: humanize(t), supports: 0, contradicts: 0, neutral: 0 }]));
  const buckets = new Array<number>(10).fill(0);
  for (const r of rows) {
    byType.get(r.type)![r.stance]++;
    buckets[Math.min(9, Math.floor(r.reliability * 10))]++;
  }
  return {
    byType: [...byType.values()],
    histogram: buckets.map((count, i) => ({ label: `${i * 10}–${i * 10 + 10}%`, count })),
  };
}

function InsightsPanel({ rows }: { rows: ExplorerRow[] }) {
  countRender('InsightsPanel');
  const theme = useMemo(readTheme, []);
  const { byType, histogram } = useMemo(() => aggregate(rows), [rows]);
  const tooltip = {
    contentStyle: { background: theme.surface, border: `1px solid ${theme.grid}`, borderRadius: 8, color: theme.text, fontSize: 12 },
    cursor: { fill: theme.grid, opacity: 0.4 },
  };

  return (
    <div className="grid grid--2 explorer-insights">
      <Card title="Stance by evidence type">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={byType} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke={theme.grid} />
            <XAxis dataKey="label" tick={{ ...tick, fill: theme.axis }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ ...tick, fill: theme.axis }} axisLine={false} tickLine={false} width={44} />
            <Tooltip {...tooltip} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="supports" name="Supports" stackId="s" fill={theme.good} />
            <Bar dataKey="contradicts" name="Contradicts" stackId="s" fill={theme.critical} />
            <Bar dataKey="neutral" name="Neutral" stackId="s" fill={theme.neutral} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Reliability distribution">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={histogram} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke={theme.grid} />
            <XAxis dataKey="label" tick={{ ...tick, fill: theme.axis }} axisLine={false} tickLine={false} interval={1} />
            <YAxis allowDecimals={false} tick={{ ...tick, fill: theme.axis }} axisLine={false} tickLine={false} width={44} />
            <Tooltip {...tooltip} />
            <Bar dataKey="count" name="Items" fill={theme.series} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

/** Memoised: re-renders only when the set of matching rows changes. */
export default memo(InsightsPanel);
