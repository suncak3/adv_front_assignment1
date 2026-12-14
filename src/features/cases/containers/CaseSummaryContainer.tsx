import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { AsyncView, Card } from '@/shared/ui';
import { fetchCase, selectCaseById, selectCaseDetailsState, updateCase } from '../model/casesSlice';
import { CaseSummary } from '../ui/CaseSummary';

export function CaseSummaryContainer({ caseId }: { caseId: string }) {
  const dispatch = useAppDispatch();
  const caseDto = useAppSelector((s) => selectCaseById(s, caseId));
  const details = useAppSelector((s) => selectCaseDetailsState(s, caseId));
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    dispatch(fetchCase(caseId));
  }, [caseId, dispatch]);

  return (
    <Card title="Case overview">
      <AsyncView status={details.status} error={details.error} isEmpty={!caseDto} onRetry={() => dispatch(fetchCase(caseId))}>
        {caseDto && (
          <CaseSummary
            caseDto={caseDto}
            updating={updating}
            onStatusChange={async (status) => {
              setUpdating(true);
              await dispatch(updateCase({ id: caseId, changes: { status } }));
              setUpdating(false);
            }}
          />
        )}
      </AsyncView>
    </Card>
  );
}

/** Lightweight hook for other compositions (page titles, breadcrumbs). */
export function useCaseTitle(caseId: string): string | undefined {
  return useAppSelector((s) => selectCaseById(s, caseId))?.title;
}
