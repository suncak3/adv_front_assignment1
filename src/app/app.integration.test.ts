import { login } from '@/features/auth';
import { addEvidence } from '@/features/evidence';
import { fetchRun, fetchRuns, startRun } from '@/features/investigation';
import { createTestApp } from '@/test/utils';

const credentials = { email: 'investigator@evidentia.dev', password: 'demo1234' };

describe('application wiring (store + services + listeners + mock API)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('rejects wrong credentials with a readable message', async () => {
    const { store } = createTestApp();
    await store.dispatch(login({ ...credentials, password: 'nope' }));
    expect(store.getState().auth.login).toMatchObject({ status: 'failed', error: 'Invalid email or password' });
  });

  it('notifies independent features when a multi-agent run finishes', async () => {
    const { store } = createTestApp();
    await store.dispatch(login(credentials));
    const started = await store.dispatch(startRun({ caseId: 'c_4', depth: 1 }));
    expect(startRun.fulfilled.match(started)).toBe(true);
    const runId = (started.payload as { id: string }).id;

    // jump past the end of the simulated pipeline
    const later = Date.now() + 60_000;
    vi.spyOn(Date, 'now').mockReturnValue(later);
    await store.dispatch(fetchRun(runId));
    await vi.waitFor(() => {
      const titles = Object.values(store.getState().notifications.entities).map((n) => n!.title);
      expect(titles).toContain('Investigation completed');
    });

    const run = store.getState().investigation.entities[runId]!;
    expect(run.status).toBe('completed');
    expect(run.claims.length).toBeGreaterThan(0);
  });

  it('marks the investigation stale when evidence changes after a run', async () => {
    const { store } = createTestApp();
    await store.dispatch(login(credentials));
    await store.dispatch(fetchRuns('c_1'));
    await store.dispatch(
      addEvidence({
        caseId: 'c_1',
        data: {
          title: 'New bank record',
          type: 'transaction',
          source: 'Bank',
          excerpt: 'Another transfer',
          reliability: 0.8,
          stance: 'supports',
          topic: 'Undisclosed payments',
        },
      }),
    );
    expect(store.getState().investigation.staleCases.c_1).toBe(true);
  });

  it('turns simulated network failures into error state', async () => {
    const { store, mockServer } = createTestApp();
    await store.dispatch(login(credentials));
    mockServer.configureNetwork({ errorRate: 1 });
    await store.dispatch(fetchRuns(undefined));
    expect(store.getState().investigation.lists['*']).toMatchObject({ status: 'failed' });
    expect(store.getState().notifications.toasts.at(-1)?.kind).toBe('error');
  });
});
