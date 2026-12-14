import type { ReactNode } from 'react';
import { humanize } from '@/shared/lib/format';
import type { ThemePreference, UserPreferences } from '../model/settingsSlice';

interface Props {
  preferences: UserPreferences;
  onChange: (patch: Partial<Omit<UserPreferences, 'network'>>) => void;
  onNetworkChange: (patch: Partial<UserPreferences['network']>) => void;
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="setting">
      <span>
        <strong>{label}</strong>
        {hint && <span className="muted small block">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="settings-section">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}

export function SettingsForm({ preferences, onChange, onNetworkChange }: Props) {
  return (
    <div className="settings">
      <Section title="Appearance">
        <div className="segmented" role="radiogroup" aria-label="Theme">
          {(['light', 'dark', 'system'] as ThemePreference[]).map((t) => (
            <button key={t} type="button" role="radio" aria-checked={preferences.theme === t} aria-pressed={preferences.theme === t} onClick={() => onChange({ theme: t })}>
              {humanize(t)}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Notifications">
        <Toggle
          label="Investigation finished"
          hint="Notify me when the agents complete or fail a run."
          checked={preferences.notifyOnRunFinished}
          onChange={(v) => onChange({ notifyOnRunFinished: v })}
        />
        <Toggle
          label="Evidence changes"
          hint="Notify me when evidence is attached to a case."
          checked={preferences.notifyOnEvidenceChange}
          onChange={(v) => onChange({ notifyOnEvidenceChange: v })}
        />
        <Toggle label="Pop-up toasts" checked={preferences.showToasts} onChange={(v) => onChange({ showToasts: v })} />
      </Section>
      <Section title="Developer: mock API network">
        <label className="setting setting--column" htmlFor="latency">
          <strong>Latency: {preferences.network.latencyMs} ms</strong>
          <input
            id="latency"
            type="range"
            min={0}
            max={3000}
            step={50}
            value={preferences.network.latencyMs}
            onChange={(e) => onNetworkChange({ latencyMs: Number(e.target.value) })}
          />
        </label>
        <label className="setting setting--column" htmlFor="error-rate">
          <strong>Simulated failure rate: {Math.round(preferences.network.errorRate * 100)}%</strong>
          <span className="muted small">Use it to demonstrate loading and error states.</span>
          <input
            id="error-rate"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={preferences.network.errorRate}
            onChange={(e) => onNetworkChange({ errorRate: Number(e.target.value) })}
          />
        </label>
      </Section>
    </div>
  );
}
