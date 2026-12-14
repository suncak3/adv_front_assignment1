import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { useDebouncedValue } from '@/shared/hooks';
import { AsyncView, Button, Card, Modal } from '@/shared/ui';
import {
  createCase,
  fetchCases,
  filtersChanged,
  mutationReset,
  selectCaseFilters,
  selectCaseListState,
  selectCaseMutation,
  selectVisibleCases,
} from '../model/casesSlice';
import { CaseFiltersBar } from '../ui/CaseFiltersBar';
import { CaseForm } from '../ui/CaseForm';
import { CaseTable } from '../ui/CaseTable';

export function CasesListContainer() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const cases = useAppSelector(selectVisibleCases);
  const list = useAppSelector(selectCaseListState);
  const filters = useAppSelector(selectCaseFilters);
  const mutation = useAppSelector(selectCaseMutation);

  const [search, setSearch] = useState(filters.search ?? '');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    dispatch(filtersChanged({ search: debouncedSearch }));
  }, [debouncedSearch, dispatch]);

  useEffect(() => {
    const promise = dispatch(fetchCases());
    return () => promise.abort();
  }, [filters, dispatch]);

  const openForm = () => {
    dispatch(mutationReset());
    setCreating(true);
  };

  return (
    <Card
      title={`Case files · ${cases.length}`}
      actions={
        <Button size="sm" onClick={openForm}>
          <Plus size={14} /> New case
        </Button>
      }
      padded={false}
    >
      <div className="card__body card__body--tight">
        <CaseFiltersBar
          search={search}
          status={filters.status}
          onSearchChange={setSearch}
          onStatusChange={(status) => dispatch(filtersChanged({ status }))}
        />
      </div>
      <AsyncView
        status={list.status}
        error={list.error}
        isEmpty={cases.length === 0}
        emptyTitle="No cases match the filters"
        onRetry={() => dispatch(fetchCases())}
      >
        <CaseTable cases={cases} />
      </AsyncView>

      <Modal open={creating} title="New investigation case" onClose={() => setCreating(false)}>
        <CaseForm
          submitting={mutation.status === 'loading'}
          error={mutation.error}
          onCancel={() => setCreating(false)}
          onSubmit={async (req) => {
            const result = await dispatch(createCase(req));
            if (createCase.fulfilled.match(result)) {
              setCreating(false);
              navigate(`/cases/${result.payload.id}`);
            }
          }}
        />
      </Modal>
    </Card>
  );
}
