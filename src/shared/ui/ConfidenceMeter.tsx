import { formatPercent } from '@/shared/lib/format';

/** Horizontal meter for a probability-like value in [0, 1]. Always paired with a numeric label. */
export function ConfidenceMeter({ value, label = 'Confidence' }: { value: number; label?: string }) {
  const tone = value >= 0.7 ? 'good' : value >= 0.45 ? 'warning' : 'critical';
  return (
    <div className="meter" title={`${label}: ${formatPercent(value)}`}>
      <div
        className="meter__track"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        aria-label={label}
      >
        <div className={`meter__fill meter__fill--${tone}`} style={{ width: `${Math.max(2, value * 100)}%` }} />
      </div>
      <span className="meter__value">{formatPercent(value)}</span>
    </div>
  );
}
