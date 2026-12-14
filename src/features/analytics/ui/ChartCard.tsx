import { useState, type ReactNode } from 'react';
import { Card } from '@/shared/ui';

export interface TableView {
  columns: string[];
  rows: Array<Array<string | number>>;
}

/** Wraps a chart with a "Chart / Table" switch so the data is never conveyed by color alone. */
export function ChartCard({ title, subtitle, table, children }: { title: string; subtitle?: string; table: TableView; children: ReactNode }) {
  const [mode, setMode] = useState<'chart' | 'table'>('chart');
  return (
    <Card
      title={title}
      actions={
        <div className="segmented segmented--sm" role="group" aria-label={`${title} view`}>
          <button type="button" aria-pressed={mode === 'chart'} onClick={() => setMode('chart')}>
            Chart
          </button>
          <button type="button" aria-pressed={mode === 'table'} onClick={() => setMode('table')}>
            Table
          </button>
        </div>
      }
    >
      {subtitle && <p className="muted small chart-subtitle">{subtitle}</p>}
      {mode === 'chart' ? (
        <div className="chart">{children}</div>
      ) : (
        <div className="table-wrap chart">
          <table className="table table--dense">
            <thead>
              <tr>
                {table.columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((cell, j) => (
                    <td key={j} className={typeof cell === 'number' ? 'num' : undefined}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
