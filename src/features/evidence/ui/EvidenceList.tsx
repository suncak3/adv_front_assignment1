import { useEffect, useRef } from 'react';
import type { EvidenceDto } from '@/shared/api/contracts';
import { cx } from '@/shared/lib/cx';
import { formatDate, humanize } from '@/shared/lib/format';
import { ConfidenceMeter } from '@/shared/ui';
import { stanceMark } from './evidenceMeta';

interface Props {
  items: EvidenceDto[];
  highlightedId?: string | null;
  onRemove?: (item: EvidenceDto) => void;
}

/** Evidence rendered as case exhibits: tag, title, quoted excerpt, provenance and reliability. */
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
            <span className="exhibit-tag">{e.id}</span>
            <span className="evidence-item__title">{e.title}</span>
          </div>
          <p className="evidence-item__excerpt">{e.excerpt}</p>
          <div className="evidence-item__meta">
            <span className={`stance stance--${e.stance}`}>
              <span aria-hidden>{stanceMark[e.stance]}</span> {humanize(e.stance)}
            </span>
            <span>{humanize(e.type)}</span>
            <span>{e.topic}</span>
            <span>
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
