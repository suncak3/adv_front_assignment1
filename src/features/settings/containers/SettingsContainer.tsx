import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { Button, Card } from '@/shared/ui';
import {
  networkChanged,
  preferencesChanged,
  preferencesRestored,
  resetDemoData,
  selectPreferences,
  selectResetState,
} from '../model/settingsSlice';
import { SettingsForm } from '../ui/SettingsForm';

export function SettingsContainer() {
  const dispatch = useAppDispatch();
  const preferences = useAppSelector(selectPreferences);
  const reset = useAppSelector(selectResetState);

  return (
    <Card
      title="Preferences"
      actions={
        <Button size="sm" variant="ghost" onClick={() => dispatch(preferencesRestored())}>
          Restore defaults
        </Button>
      }
    >
      <SettingsForm
        preferences={preferences}
        onChange={(patch) => dispatch(preferencesChanged(patch))}
        onNetworkChange={(patch) => dispatch(networkChanged(patch))}
      />
      <div className="danger-zone">
        <div>
          <strong>Reset demo data</strong>
          <p className="muted small">Restores the seeded cases, evidence and runs of the mock backend.</p>
          {reset.error && <p className="form__error">{reset.error}</p>}
        </div>
        <Button
          variant="danger"
          size="sm"
          loading={reset.status === 'loading'}
          onClick={async () => {
            const res = await dispatch(resetDemoData());
            if (resetDemoData.fulfilled.match(res)) window.location.reload();
          }}
        >
          Reset
        </Button>
      </div>
    </Card>
  );
}
