import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import type { EvidenceStance } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';
import { AsyncView, Button, Card, Modal } from '@/shared/ui';
import {
  addEvidence,
  fetchEvidence,
  mutationReset,
  removeEvidence,
  selectEvidenceByCase,
  selectEvidenceLoadState,
  selectEvidenceMutation,
} from '../model/evidenceSlice';
import { EvidenceForm } from '../ui/EvidenceForm';
import { EvidenceList } from '../ui/EvidenceList';
import { STANCES } from '../ui/evidenceMeta';

interface Props {
  caseId: string;
  /** Set by the page when another component (e.g. a claim citation) points at an item. */
  highlightedId?: string | null;
  readOnly?: boolean;
}

export function EvidencePanelContainer({ caseId, highlightedId, readOnly }: Props) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => selectEvidenceByCase(s, caseId));
  const load = useAppSelector((s) => selectEvidenceLoadState(s, caseId));
  const mutation = useAppSelector(selectEvidenceMutation);
  const [stance, setStance] = useState<EvidenceStance | 'all'>('all');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    dispatch(fetchEvidence(caseId));
  }, [caseId, dispatch]);

  const topics = useMemo(() => [...new Set(items.map((e) => e.topic))], [items]);
  const visible = stance === 'all' ? items : items.filter((e) => e.stance === stance);

  return (
    <Card
      title={`Exhibits · ${items.length}`}
      actions={
        !readOnly && (
          <Button
            size="sm"
            onClick={() => {
              dispatch(mutationReset());
              setAdding(true);
            }}
          >
            <Plus size={14} /> Attach
          </Button>
        )
      }
    >
      <div className="segmented segmented--sm" role="group" aria-label="Filter evidence by stance">
        {(['all', ...STANCES] as const).map((s) => (
          <button key={s} type="button" aria-pressed={stance === s} onClick={() => setStance(s)}>
            {humanize(s)}
          </button>
        ))}
      </div>
      <AsyncView
        status={load.status}
        error={load.error}
        isEmpty={visible.length === 0}
        emptyTitle="No evidence yet"
        emptyHint="Agents need evidence to reason about the hypothesis."
        onRetry={() => dispatch(fetchEvidence(caseId))}
      >
        <EvidenceList
          items={visible}
          highlightedId={highlightedId}
          onRemove={readOnly ? undefined : (e) => dispatch(removeEvidence({ id: e.id, caseId }))}
        />
      </AsyncView>

      <Modal open={adding} title="Attach evidence" onClose={() => setAdding(false)}>
        <EvidenceForm
          knownTopics={topics}
          submitting={mutation.status === 'loading'}
          error={mutation.error}
          onCancel={() => setAdding(false)}
          onSubmit={async (data) => {
            const result = await dispatch(addEvidence({ caseId, data }));
            if (addEvidence.fulfilled.match(result)) setAdding(false);
          }}
        />
      </Modal>
    </Card>
  );
}
