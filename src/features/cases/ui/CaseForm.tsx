import { useState, type FormEvent } from 'react';
import type { CaseCategory, CasePriority, CreateCaseRequest } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';
import { Button, Field } from '@/shared/ui';

const CATEGORIES: CaseCategory[] = ['financial_fraud', 'cyber_incident', 'compliance', 'misconduct'];
const PRIORITIES: CasePriority[] = ['low', 'medium', 'high', 'critical'];

interface Props {
  submitting: boolean;
  error: string | null;
  onSubmit: (req: CreateCaseRequest) => void;
  onCancel: () => void;
}

export function CaseForm({ submitting, error, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<CreateCaseRequest>({
    title: '',
    description: '',
    hypothesis: '',
    priority: 'medium',
    category: 'financial_fraud',
  });
  const set = <K extends keyof CreateCaseRequest>(key: K, value: CreateCaseRequest[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form className="form" onSubmit={submit}>
      <Field label="Title" htmlFor="case-title">
        <input id="case-title" value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
      </Field>
      <Field label="Description" htmlFor="case-desc">
        <textarea id="case-desc" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <Field label="Working hypothesis (what the agents should verify)" htmlFor="case-hyp">
        <textarea id="case-hyp" rows={2} value={form.hypothesis} onChange={(e) => set('hypothesis', e.target.value)} />
      </Field>
      <div className="form__row">
        <Field label="Category" htmlFor="case-cat">
          <select id="case-cat" value={form.category} onChange={(e) => set('category', e.target.value as CaseCategory)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {humanize(c)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Priority" htmlFor="case-prio">
          <select id="case-prio" value={form.priority} onChange={(e) => set('priority', e.target.value as CasePriority)}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {humanize(p)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {error && <p className="form__error">{error}</p>}
      <div className="form__actions">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Create case
        </Button>
      </div>
    </form>
  );
}
