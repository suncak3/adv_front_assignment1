import { Link } from 'react-router-dom';
import type { NotificationDto, NotificationKind } from '@/shared/api/contracts';
import { cx } from '@/shared/lib/cx';
import { formatRelative } from '@/shared/lib/format';

export const kindIcon: Record<NotificationKind, string> = { info: 'ℹ', success: '✓', warning: '⚠', error: '✕' };

interface Props {
  items: NotificationDto[];
  onOpen: (n: NotificationDto) => void;
  compact?: boolean;
}

export function NotificationList({ items, onOpen, compact }: Props) {
  return (
    <ul className={cx('notification-list', compact && 'notification-list--compact')}>
      {items.map((n) => {
        const body = (
          <>
            <span className={`notification__icon notification__icon--${n.kind}`} aria-label={n.kind}>
              {kindIcon[n.kind]}
            </span>
            <span className="notification__text">
              <strong>{n.title}</strong>
              <span className="muted small">{n.message}</span>
              <span className="muted small">{formatRelative(n.createdAt)}</span>
            </span>
            {!n.read && <span className="notification__dot" aria-label="unread" />}
          </>
        );
        return (
          <li key={n.id} className={cx('notification', !n.read && 'notification--unread')}>
            {n.link ? (
              <Link to={n.link} className="notification__body" onClick={() => onOpen(n)}>
                {body}
              </Link>
            ) : (
              <button type="button" className="notification__body" onClick={() => onOpen(n)}>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
