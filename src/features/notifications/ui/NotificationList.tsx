import { Link } from 'react-router-dom';
import type { NotificationDto } from '@/shared/api/contracts';
import { cx } from '@/shared/lib/cx';
import { formatRelative } from '@/shared/lib/format';
import { KindIcon } from './KindIcon';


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
            <KindIcon kind={n.kind} className={`notification__icon notification__icon--${n.kind}`} />
            <span className="notification__text">
              <strong>{n.title}</strong>
              <span className="muted small">{n.message}</span>
              <span className="notification__time">{formatRelative(n.createdAt)}</span>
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
