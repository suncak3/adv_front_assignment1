import { useState, type FormEvent } from 'react';
import type { CreateEvidenceRequest, EvidenceStance, EvidenceType } from '@/shared/api/contracts';
import { humanize } from '@/shared/lib/format';
import { Button, Field } from '@/shared/ui';
import { EVIDENCE_TYPES, STANCES } from './evidenceMeta';

interface Props {
  knownTopics: string[];
  submitting: boolean;
  error: string | null;
  onSubmit: (req: CreateEvidenceRequest) => void;
  onCancel: () => void;
}

export function EvidenceForm({ knownTopics, submitting, error, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<CreateEvidenceRequest>({
    title: '',
    type: 'document',
    source: '',
    excerpt: '',
    reliability: 0.7,
    stance: 'supports',
    topic: knownTopics[0] ?? '',
  });
  const set = <K extends keyof CreateEvidenceRequest>(k: K, v: CreateEvidenceRequest[K]) => setForm((f) => ({ ...f, [k]: v }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form className="form" onSubmit={submit}>
      <Field label="Title" htmlFor="ev-title">
        <input id="ev-title" value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus />
      </Field>
      <div className="form__row">
        <Field label="Type" htmlFor="ev-type">
          <select id="ev-type" value={form.type} onChange={(e) => set('type', e.target.value as EvidenceType)}>
            {EVIDENCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Relation to hypothesis" htmlFor="ev-stance">
          <select id="ev-stance" value={form.stance} onChange={(e) => set('stance', e.target.value as EvidenceStance)}>
            {STANCES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="form__row">
        <Field label="Topic (sub-question)" htmlFor="ev-topic">
          <input id="ev-topic" list="ev-topics" value={form.topic} onChange={(e) => set('topic', e.target.value)} />
          <datalist id="ev-topics">
            {knownTopics.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>
        <Field label="Source" htmlFor="ev-source">
          <input id="ev-source" value={form.source} onChange={(e) => set('source', e.target.value)} />
        </Field>
      </div>
      <Field label="Excerpt" htmlFor="ev-excerpt">
        <textarea id="ev-excerpt" rows={3} value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
      </Field>
      <Field label={`Source reliability: ${Math.round(form.reliability * 100)}%`} htmlFor="ev-rel">
        <input
          id="ev-rel"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={form.reliability}
          onChange={(e) => set('reliability', Number(e.target.value))}
        />
      </Field>
      {error && <p className="form__error">{error}</p>}
      <div className="form__actions">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Attach evidence
        </Button>
      </div>
    </form>
  );
}
