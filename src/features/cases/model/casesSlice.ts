import { createAsyncThunk, createEntityAdapter, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CaseDto, CreateCaseRequest, UpdateCaseRequest } from '@/shared/api/contracts';
import { errorMessage } from '@/shared/lib/format';
import { sessionCleared } from '@/shared/model/session';
import type { AsyncState } from '@/shared/types/async';
import type { CaseFilters, CasesApi } from '../api/casesApi';

export interface CasesDeps {
  casesApi: CasesApi;
}

const adapter = createEntityAdapter<CaseDto>({
  sortComparer: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
});

export interface CasesState extends ReturnType<typeof adapter.getInitialState> {
  filters: CaseFilters;
  /** ids returned by the last list request (the store may also hold cases loaded individually) */
  listIds: string[];
  list: AsyncState & { requestId: string | null };
  details: Record<string, AsyncState>;
  mutation: AsyncState;
}

const initialState: CasesState = adapter.getInitialState({
  filters: {},
  listIds: [],
  list: { status: 'idle', error: null, requestId: null },
  details: {},
  mutation: { status: 'idle', error: null },
});

const createThunk = createAsyncThunk.withTypes<{ extra: CasesDeps; rejectValue: string; state: { cases: CasesState } }>();

export const fetchCases = createThunk('cases/fetchList', async (_: void, { extra, getState, rejectWithValue, signal }) => {
  try {
    const list = await extra.casesApi.list(getState().cases.filters);
    if (signal.aborted) throw new Error('aborted');
    return list;
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

export const fetchCase = createThunk('cases/fetchOne', async (id: string, { extra, rejectWithValue }) => {
  try {
    return await extra.casesApi.get(id);
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

export const createCase = createThunk('cases/create', async (req: CreateCaseRequest, { extra, rejectWithValue }) => {
  try {
    return await extra.casesApi.create(req);
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

export const updateCase = createThunk(
  'cases/update',
  async ({ id, changes }: { id: string; changes: UpdateCaseRequest }, { extra, rejectWithValue }) => {
    try {
      return await extra.casesApi.update(id, changes);
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  },
);

const casesSlice = createSlice({
  name: 'cases',
  initialState,
  reducers: {
    filtersChanged(state, action: PayloadAction<CaseFilters>) {
      state.filters = { ...state.filters, ...action.payload };
    },
    mutationReset(state) {
      state.mutation = { status: 'idle', error: null };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCases.pending, (s, a) => {
        s.list = { status: 'loading', error: null, requestId: a.meta.requestId };
      })
      .addCase(fetchCases.fulfilled, (s, a) => {
        // Ignore out-of-order responses (e.g. user typed quickly in the search box)
        if (s.list.requestId !== a.meta.requestId) return;
        adapter.upsertMany(s, a.payload);
        s.listIds = a.payload.map((c) => c.id);
        s.list = { status: 'succeeded', error: null, requestId: null };
      })
      .addCase(fetchCases.rejected, (s, a) => {
        if (s.list.requestId !== a.meta.requestId) return;
        s.list = { status: 'failed', error: a.payload ?? 'Failed to load cases', requestId: null };
      })
      .addCase(fetchCase.pending, (s, a) => {
        s.details[a.meta.arg] = { status: 'loading', error: null };
      })
      .addCase(fetchCase.fulfilled, (s, a) => {
        adapter.upsertOne(s, a.payload);
        s.details[a.meta.arg] = { status: 'succeeded', error: null };
      })
      .addCase(fetchCase.rejected, (s, a) => {
        s.details[a.meta.arg] = { status: 'failed', error: a.payload ?? 'Failed to load case' };
      })
      .addCase(createCase.pending, (s) => {
        s.mutation = { status: 'loading', error: null };
      })
      .addCase(createCase.fulfilled, (s, a) => {
        adapter.addOne(s, a.payload);
        s.listIds.unshift(a.payload.id);
        s.mutation = { status: 'succeeded', error: null };
      })
      .addCase(createCase.rejected, (s, a) => {
        s.mutation = { status: 'failed', error: a.payload ?? 'Failed to create case' };
      })
      .addCase(updateCase.fulfilled, (s, a) => {
        adapter.upsertOne(s, a.payload);
      })
      .addCase(sessionCleared, () => initialState);
  },
});

export const { filtersChanged, mutationReset } = casesSlice.actions;
export const casesReducer = casesSlice.reducer;

type WithCases = { cases: CasesState };
const selectors = adapter.getSelectors<WithCases>((s) => s.cases);
export const selectCaseById = selectors.selectById;
export const selectAllCases = selectors.selectAll;
export const selectCaseFilters = (s: WithCases) => s.cases.filters;
export const selectCaseListState = (s: WithCases) => s.cases.list;
export const selectCaseDetailsState = (s: WithCases, id: string): AsyncState =>
  s.cases.details[id] ?? { status: 'idle', error: null };
export const selectCaseMutation = (s: WithCases) => s.cases.mutation;

/** Memoised: cases from the last list request, in server order. */
export const selectVisibleCases = createSelector(
  [(s: WithCases) => s.cases.listIds, (s: WithCases) => s.cases.entities],
  (ids, entities) => ids.map((id) => entities[id]).filter((c): c is CaseDto => Boolean(c)),
);
