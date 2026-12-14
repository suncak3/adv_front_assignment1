import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { AsyncView, Card } from '@/shared/ui';
import { fetchCases, selectCaseListState, selectVisibleCases } from '../model/casesSlice';
import { CaseTable } from '../ui/CaseTable';

/** Dashboard widget: reuses the same store slice and presenter as the full case list. */
export function RecentCasesWidget({ limit = 5 }: { limit?: number }) {
  const dispatch = useAppDispatch();
  const cases = useAppSelector(selectVisibleCases);
  const list = useAppSelector(selectCaseListState);

  useEffect(() => {
    if (list.status === 'idle') dispatch(fetchCases());
  }, [list.status, dispatch]);

  return (
    <Card title="Active cases" actions={<Link to="/cases">View all →</Link>} padded={false}>
      <AsyncView status={list.status} error={list.error} isEmpty={cases.length === 0} onRetry={() => dispatch(fetchCases())}>
        <CaseTable compact cases={cases.filter((c) => c.status !== 'closed').slice(0, limit)} />
      </AsyncView>
    </Card>
  );
}
