import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartTheme } from '../hooks/useChartTheme';

const HEIGHT = 240;

function tooltipStyle(theme: ChartTheme) {
  return {
    contentStyle: {
      background: theme.surface,
      border: `1px solid ${theme.grid}`,
      borderRadius: 8,
      color: theme.text,
      fontSize: 12,
      fontFamily: 'Onest Variable, sans-serif',
      boxShadow: '0 8px 24px rgb(0 0 0 / 0.12)',
    },
    labelStyle: { color: theme.text, fontWeight: 600 },
    itemStyle: { color: theme.text },
    cursor: { fill: theme.grid, opacity: 0.4 },
  };
}

interface HBarProps {
  data: Array<{ label: string; value: number }>;
  theme: ChartTheme;
  valueLabel: string;
  format?: (v: number) => string;
}

/** Single-series horizontal bar chart: one hue, thin bars, rounded data-end, direct value labels. */
export function HorizontalBars({ data, theme, valueLabel, format = String }: HBarProps) {
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 8 }} barCategoryGap="28%">
        <CartesianGrid horizontal={false} stroke={theme.grid} />
        <XAxis type="number" allowDecimals={false} tick={{ fill: theme.axis, fontSize: 11, fontFamily: 'JetBrains Mono Variable, monospace' }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="label" width={110} tick={{ fill: theme.axis, fontSize: 11, fontFamily: 'JetBrains Mono Variable, monospace' }} axisLine={false} tickLine={false} />
        <Tooltip {...tooltipStyle(theme)} formatter={(v: number) => [format(v), valueLabel]} />
        <Bar dataKey="value" name={valueLabel} fill={theme.series1} radius={[0, 4, 4, 0]} maxBarSize={22}>
          <LabelList dataKey="value" position="right" formatter={format} fill={theme.text} fontSize={11} fontFamily="JetBrains Mono Variable, monospace" />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

interface TrendProps {
  data: Array<{ label: string; value: number; caseTitle: string }>;
  theme: ChartTheme;
}

export function ConfidenceTrend({ data, theme }: TrendProps) {
  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <LineChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: 0 }}>
        <CartesianGrid vertical={false} stroke={theme.grid} />
        <XAxis dataKey="label" tick={{ fill: theme.axis, fontSize: 11, fontFamily: 'JetBrains Mono Variable, monospace' }} axisLine={false} tickLine={false} />
        <YAxis
          domain={[0, 1]}
          ticks={[0, 0.25, 0.5, 0.75, 1]}
          tickFormatter={(v: number) => `${v * 100}%`}
          tick={{ fill: theme.axis, fontSize: 11, fontFamily: 'JetBrains Mono Variable, monospace' }}
          axisLine={false}
          tickLine={false}
          width={44}
        />
        <Tooltip
          {...tooltipStyle(theme)}
          cursor={{ stroke: theme.axis, strokeDasharray: '3 3' }}
          formatter={(v: number) => [`${Math.round(v * 100)}%`, 'Confidence']}
          labelFormatter={(label, payload) => `${label} · ${payload?.[0]?.payload?.caseTitle ?? ''}`}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke={theme.series1}
          strokeWidth={2}
          dot={{ r: 4, fill: theme.series1, stroke: theme.surface, strokeWidth: 2 }}
          activeDot={{ r: 6, stroke: theme.surface, strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
