import type { CaseDto } from '@/shared/api/contracts';
import { casesReducer, fetchCases, filtersChanged, selectVisibleCases } from './casesSlice';

const c = (id: string): CaseDto =>
  ({ id, title: id, updatedAt: new Date().toISOString() }) as CaseDto;

describe('casesSlice', () => {
  it('ignores out-of-order list responses (predictable updates)', () => {
    let state = casesReducer(undefined, { type: '@@init' });
    state = casesReducer(state, fetchCases.pending('req-1', undefined));
    state = casesReducer(state, fetchCases.pending('req-2', undefined)); // user changed a filter
    state = casesReducer(state, fetchCases.fulfilled([c('new')], 'req-2', undefined));
    state = casesReducer(state, fetchCases.fulfilled([c('stale')], 'req-1', undefined)); // late response

    expect(selectVisibleCases({ cases: state }).map((x) => x.id)).toEqual(['new']);
    expect(state.list.status).toBe('succeeded');
  });

  it('stores the error message from rejectWithValue', () => {
    let state = casesReducer(undefined, fetchCases.pending('r', undefined));
    state = casesReducer(state, fetchCases.rejected(null, 'r', undefined, 'Boom'));
    expect(state.list).toMatchObject({ status: 'failed', error: 'Boom' });
  });

  it('merges filters', () => {
    let state = casesReducer(undefined, filtersChanged({ status: 'open' }));
    state = casesReducer(state, filtersChanged({ search: 'fraud' }));
    expect(state.filters).toEqual({ status: 'open', search: 'fraud' });
  });
});
