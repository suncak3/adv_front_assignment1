import { useEffect, useRef } from 'react';
import type { EvidenceDto } from '@/shared/api/contracts';
import { cx } from '@/shared/lib/cx';
import { formatDate, humanize } from '@/shared/lib/format';
import { Badge, ConfidenceMeter } from '@/shared/ui';
import { stanceIcon, stanceTone } from './evidenceMeta';

interface Props {
  items: EvidenceDto[];
  highlightedId?: string | null;
  onRemove?: (item: EvidenceDto) => void;
}

export function EvidenceList({ items, highlightedId, onRemove }: Props) {
  const highlightedRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    highlightedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightedId]);

  return (
    <ul className="evidence-list">
      {items.map((e) => (
        <li
          key={e.id}
          id={`evidence-${e.id}`}
          ref={e.id === highlightedId ? highlightedRef : undefined}
          className={cx('evidence-item', e.id === highlightedId && 'evidence-item--highlighted')}
        >
          <div className="evidence-item__head">
            <span className="evidence-item__title">{e.title}</span>
            <span className="muted small mono">{e.id}</span>
          </div>
          <p className="evidence-item__excerpt">“{e.excerpt}”</p>
          <div className="evidence-item__meta">
            <Badge tone={stanceTone[e.stance]}>
              {stanceIcon[e.stance]} {humanize(e.stance)}
            </Badge>
            <Badge>{humanize(e.type)}</Badge>
            <span className="small muted">Topic: {e.topic}</span>
            <span className="small muted">
              {e.source} · {formatDate(e.collectedAt)}
            </span>
          </div>
          <div className="evidence-item__footer">
            <ConfidenceMeter value={e.reliability} label="Reliability" />
            {onRemove && (
              <button type="button" className="link-btn link-btn--danger" onClick={() => onRemove(e)}>
                Remove
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
