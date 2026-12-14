import { createAsyncThunk, createEntityAdapter, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { InvestigationRunDto, RunStatus } from '@/shared/api/contracts';
import { errorMessage } from '@/shared/lib/format';
import { sessionCleared } from '@/shared/model/session';
import type { AsyncState } from '@/shared/types/async';
import type { InvestigationApi } from '../api/investigationApi';

export interface InvestigationDeps {
  investigationApi: InvestigationApi;
}

const adapter = createEntityAdapter<InvestigationRunDto>({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt),
});

export interface InvestigationState extends ReturnType<typeof adapter.getInitialState> {
  /** key: caseId, or "*" for the list of all runs */
  lists: Record<string, AsyncState>;
  start: Record<string, AsyncState>;
  /** Cases whose evidence changed after the latest run - set from outside via `runMarkedStale`. */
  staleCases: Record<string, boolean>;
}

const initialState: InvestigationState = adapter.getInitialState({ lists: {}, start: {}, staleCases: {} });

const createThunk = createAsyncThunk.withTypes<{ extra: InvestigationDeps; rejectValue: string }>();

export const ACTIVE_STATUSES: RunStatus[] = ['queued', 'running'];
export const isRunActive = (run: InvestigationRunDto | undefined) => !!run && ACTIVE_STATUSES.includes(run.status);

export const fetchRuns = createThunk('investigation/fetchRuns', async (caseId: string | undefined, { extra, rejectWithValue }) => {
  try {
    return await extra.investigationApi.listRuns(caseId);
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

/** Used for polling an active run. */
export const fetchRun = createThunk('investigation/fetchRun', async (id: string, { extra, rejectWithValue }) => {
  try {
    return await extra.investigationApi.getRun(id);
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

export const startRun = createThunk(
  'investigation/startRun',
  async ({ caseId, depth }: { caseId: string; depth: 1 | 2 | 3 }, { extra, rejectWithValue }) => {
    try {
      return await extra.investigationApi.startRun(caseId, { verificationDepth: depth });
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  },
);

const slice = createSlice({
  name: 'investigation',
  initialState,
  reducers: {
    runMarkedStale(state, action: PayloadAction<{ caseId: string }>) {
      state.staleCases[action.payload.caseId] = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRuns.pending, (s, a) => {
        s.lists[a.meta.arg ?? '*'] = { status: 'loading', error: null };
      })
      .addCase(fetchRuns.fulfilled, (s, a) => {
        adapter.upsertMany(s, a.payload);
        s.lists[a.meta.arg ?? '*'] = { status: 'succeeded', error: null };
      })
      .addCase(fetchRuns.rejected, (s, a) => {
        s.lists[a.meta.arg ?? '*'] = { status: 'failed', error: a.payload ?? 'Failed to load runs' };
      })
      .addCase(fetchRun.fulfilled, (s, a) => {
        adapter.upsertOne(s, a.payload);
      })
      .addCase(startRun.pending, (s, a) => {
        s.start[a.meta.arg.caseId] = { status: 'loading', error: null };
      })
      .addCase(startRun.fulfilled, (s, a) => {
        adapter.upsertOne(s, a.payload);
        s.start[a.meta.arg.caseId] = { status: 'succeeded', error: null };
        delete s.staleCases[a.meta.arg.caseId];
      })
      .addCase(startRun.rejected, (s, a) => {
        s.start[a.meta.arg.caseId] = { status: 'failed', error: a.payload ?? 'Failed to start investigation' };
      })
      .addCase(sessionCleared, () => initialState);
  },
});

export const { runMarkedStale } = slice.actions;
export const investigationReducer = slice.reducer;

type WithInvestigation = { investigation: InvestigationState };
const selectors = adapter.getSelectors<WithInvestigation>((s) => s.investigation);
export const selectAllRuns = selectors.selectAll;
export const selectRunById = selectors.selectById;

export const selectRunsByCase = createSelector(
  [selectAllRuns, (_: WithInvestigation, caseId: string) => caseId],
  (runs, caseId) => runs.filter((r) => r.caseId === caseId),
);
export const selectLatestRunForCase = (s: WithInvestigation, caseId: string) => selectRunsByCase(s, caseId)[0];
export const selectRunListState = (s: WithInvestigation, key = '*'): AsyncState =>
  s.investigation.lists[key] ?? { status: 'idle', error: null };
export const selectStartState = (s: WithInvestigation, caseId: string): AsyncState =>
  s.investigation.start[caseId] ?? { status: 'idle', error: null };
export const selectIsCaseStale = (s: WithInvestigation, caseId: string) => Boolean(s.investigation.staleCases[caseId]);
export const selectActiveRunCount = createSelector([selectAllRuns], (runs) => runs.filter(isRunActive).length);
