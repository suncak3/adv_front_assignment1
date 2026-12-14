import { isAnyOf, isRejectedWithValue, type TypedStartListening } from '@reduxjs/toolkit';
import { storage, STORAGE_KEYS } from '@/core/storage/storage';
import { login } from '@/features/auth';
import { createCase, fetchCase } from '@/features/cases';
import { addEvidence, removeEvidence } from '@/features/evidence';
import { fetchRun, fetchRuns, isRunActive, runMarkedStale, startRun } from '@/features/investigation';
import { fetchNotifications, pushNotification, toastShown } from '@/features/notifications';
import { networkChanged, preferencesChanged, preferencesRestored } from '@/features/settings';
import type { AppServices } from './services';
import type { AppDispatch, RootState } from './store';

type StartListening = TypedStartListening<RootState, AppDispatch, AppServices>;

/**
 * Cross-feature orchestration lives here - in the application layer - so the features
 * themselves stay independent: a feature publishes actions and exposes inputs,
 * this module decides how they are connected (mediator / event-driven communication).
 */
export function registerListeners(startListening: StartListening): void {
  /* investigation -> notifications, cases: a run reached a terminal state.
     Any update of runs (single poll or list refresh) is diffed against the previous state,
     so the transition is detected exactly once, whichever request observes it first. */
  startListening({
    matcher: isAnyOf(fetchRun.fulfilled, fetchRuns.fulfilled),
    effect: (_, api) => {
      const before = api.getOriginalState().investigation.entities;
      const finished = Object.values(api.getState().investigation.entities).filter(
        (run) => run && !isRunActive(run) && isRunActive(before[run.id]),
      );
      const prefs = api.getState().settings.preferences;

      for (const run of finished) {
        if (!run) continue;
        api.dispatch(fetchCase(run.caseId)); // refresh "last confidence" on the case
        const ok = run.status === 'completed';
        const message = ok
          ? `Agents finished "${run.caseTitle}" with ${Math.round((run.overallConfidence ?? 0) * 100)}% confidence.`
          : `Investigation of "${run.caseTitle}" failed: ${run.steps.find((s) => s.status === 'failed')?.output ?? 'unknown error'}`;
        if (prefs.notifyOnRunFinished) {
          api.dispatch(
            pushNotification({
              kind: ok ? 'success' : 'error',
              title: ok ? 'Investigation completed' : 'Investigation failed',
              message,
              link: `/cases/${run.caseId}`,
            }),
          );
        }
        if (prefs.showToasts) api.dispatch(toastShown({ kind: ok ? 'success' : 'error', message }));
      }
    },
  });

  /* evidence -> investigation, cases, notifications: evidence of a case changed */
  startListening({
    matcher: isAnyOf(addEvidence.fulfilled, removeEvidence.fulfilled),
    effect: (action, api) => {
      if (!addEvidence.fulfilled.match(action) && !removeEvidence.fulfilled.match(action)) return;
      const caseId = action.meta.arg.caseId;
      const hasRuns = Object.values(api.getState().investigation.entities).some((r) => r?.caseId === caseId);
      if (hasRuns) api.dispatch(runMarkedStale({ caseId }));
      api.dispatch(fetchCase(caseId));

      if (addEvidence.fulfilled.match(action)) {
        const prefs = api.getState().settings.preferences;
        if (prefs.notifyOnEvidenceChange) {
          api.dispatch(
            pushNotification({
              kind: 'info',
              title: 'Evidence attached',
              message: `"${action.payload.title}" was added to the case.`,
              link: `/cases/${caseId}`,
            }),
          );
        }
        if (prefs.showToasts) api.dispatch(toastShown({ kind: 'success', message: 'Evidence attached' }));
      }
    },
  });

  startListening({
    actionCreator: startRun.fulfilled,
    effect: (action, api) => {
      api.dispatch(fetchCase(action.meta.arg.caseId)); // server moves an open case to "in progress"
      if (api.getState().settings.preferences.showToasts)
        api.dispatch(toastShown({ kind: 'info', message: 'Agents started - planner is decomposing the hypothesis…' }));
      api.dispatch(fetchRuns(undefined));
    },
  });

  startListening({
    actionCreator: createCase.fulfilled,
    effect: (action, api) => {
      api.dispatch(toastShown({ kind: 'success', message: `Case "${action.payload.title}" created` }));
    },
  });

  startListening({
    actionCreator: login.fulfilled,
    effect: (action, api) => {
      api.dispatch(fetchNotifications());
      api.dispatch(toastShown({ kind: 'info', message: `Welcome back, ${action.payload.fullName.split(' ')[0]}!` }));
    },
  });

  /* Global error reporting for user-initiated requests. Polling and session restore fail silently. */
  startListening({
    predicate: (action) =>
      isRejectedWithValue(action) && !/^(investigation\/fetchRun|auth\/restoreSession|auth\/login)\//.test(action.type),
    effect: (action, api) => {
      if (!api.getState().settings.preferences.showToasts) return;
      api.dispatch(toastShown({ kind: 'error', message: String((action as { payload?: unknown }).payload) }));
    },
  });

  /* settings -> persistence + transport configuration */
  startListening({
    matcher: isAnyOf(preferencesChanged, networkChanged, preferencesRestored),
    effect: (_, api) => {
      const prefs = api.getState().settings.preferences;
      storage.set(STORAGE_KEYS.settings, prefs);
      api.extra.mockServer?.configureNetwork(prefs.network);
    },
  });
}
