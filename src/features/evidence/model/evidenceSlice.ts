import { createAsyncThunk, createEntityAdapter, createSelector, createSlice } from '@reduxjs/toolkit';
import type { CreateEvidenceRequest, EvidenceDto } from '@/shared/api/contracts';
import { errorMessage } from '@/shared/lib/format';
import { sessionCleared } from '@/shared/model/session';
import type { AsyncState } from '@/shared/types/async';
import type { EvidenceApi } from '../api/evidenceApi';

export interface EvidenceDeps {
  evidenceApi: EvidenceApi;
}

const adapter = createEntityAdapter<EvidenceDto>({
  sortComparer: (a, b) => b.collectedAt.localeCompare(a.collectedAt),
});

export interface EvidenceState extends ReturnType<typeof adapter.getInitialState> {
  byCase: Record<string, AsyncState>;
  mutation: AsyncState;
  /** Items removed optimistically, kept until the server confirms (rollback buffer). */
  pendingRemoval: Record<string, EvidenceDto>;
}

const initialState: EvidenceState = adapter.getInitialState({
  byCase: {},
  mutation: { status: 'idle', error: null },
  pendingRemoval: {},
});

const createThunk = createAsyncThunk.withTypes<{ extra: EvidenceDeps; rejectValue: string }>();

export const fetchEvidence = createThunk('evidence/fetchByCase', async (caseId: string, { extra, rejectWithValue }) => {
  try {
    return await extra.evidenceApi.listByCase(caseId);
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

export const addEvidence = createThunk(
  'evidence/add',
  async ({ caseId, data }: { caseId: string; data: CreateEvidenceRequest }, { extra, rejectWithValue }) => {
    try {
      return await extra.evidenceApi.create(caseId, data);
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  },
);

export const removeEvidence = createThunk(
  'evidence/remove',
  async ({ id }: { id: string; caseId: string }, { extra, rejectWithValue }) => {
    try {
      await extra.evidenceApi.remove(id);
      return id;
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  },
);

const evidenceSlice = createSlice({
  name: 'evidence',
  initialState,
  reducers: {
    mutationReset(state) {
      state.mutation = { status: 'idle', error: null };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEvidence.pending, (s, a) => {
        s.byCase[a.meta.arg] = { status: 'loading', error: null };
      })
      .addCase(fetchEvidence.fulfilled, (s, a) => {
        const caseId = a.meta.arg;
        // replace this case's items, keep the others
        adapter.removeMany(
          s,
          Object.values(s.entities)
            .filter((e) => e!.caseId === caseId)
            .map((e) => e!.id),
        );
        adapter.upsertMany(s, a.payload);
        s.byCase[caseId] = { status: 'succeeded', error: null };
      })
      .addCase(fetchEvidence.rejected, (s, a) => {
        s.byCase[a.meta.arg] = { status: 'failed', error: a.payload ?? 'Failed to load evidence' };
      })
      .addCase(addEvidence.pending, (s) => {
        s.mutation = { status: 'loading', error: null };
      })
      .addCase(addEvidence.fulfilled, (s, a) => {
        adapter.addOne(s, a.payload);
        s.mutation = { status: 'succeeded', error: null };
      })
      .addCase(addEvidence.rejected, (s, a) => {
        s.mutation = { status: 'failed', error: a.payload ?? 'Failed to add evidence' };
      })
      // optimistic removal with rollback on failure
      .addCase(removeEvidence.pending, (s, a) => {
        const item = s.entities[a.meta.arg.id];
        if (item) {
          s.pendingRemoval[item.id] = item;
          adapter.removeOne(s, item.id);
        }
      })
      .addCase(removeEvidence.fulfilled, (s, a) => {
        delete s.pendingRemoval[a.payload];
      })
      .addCase(removeEvidence.rejected, (s, a) => {
        const item = s.pendingRemoval[a.meta.arg.id];
        if (item) {
          adapter.addOne(s, item);
          delete s.pendingRemoval[item.id];
        }
      })
      .addCase(sessionCleared, () => initialState);
  },
});

export const { mutationReset } = evidenceSlice.actions;
export const evidenceReducer = evidenceSlice.reducer;

type WithEvidence = { evidence: EvidenceState };
const { selectAll } = adapter.getSelectors<WithEvidence>((s) => s.evidence);

export const selectEvidenceByCase = createSelector(
  [selectAll, (_: WithEvidence, caseId: string) => caseId],
  (items, caseId) => items.filter((e) => e.caseId === caseId),
);
export const selectEvidenceLoadState = (s: WithEvidence, caseId: string): AsyncState =>
  s.evidence.byCase[caseId] ?? { status: 'idle', error: null };
export const selectEvidenceMutation = (s: WithEvidence) => s.evidence.mutation;
