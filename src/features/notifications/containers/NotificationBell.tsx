import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { useClickOutside } from '@/shared/hooks';
import { EmptyState } from '@/shared/ui';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  selectAllNotifications,
  selectNotificationsLoad,
  selectUnreadCount,
} from '../model/notificationsSlice';
import { NotificationList } from '../ui/NotificationList';

export function NotificationBell() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectAllNotifications);
  const unread = useAppSelector(selectUnreadCount);
  const load = useAppSelector(selectNotificationsLoad);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  useEffect(() => {
    if (load.status === 'idle') dispatch(fetchNotifications());
  }, [load.status, dispatch]);

  return (
    <div className="dropdown" ref={ref}>
      <button
        type="button"
        className="icon-btn bell"
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={17} strokeWidth={1.75} />
        {unread > 0 && <span className="bell__count">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="dropdown__menu dropdown__menu--wide">
          <div className="dropdown__header dropdown__header--row">
            <strong>Notifications</strong>
            <button type="button" className="link-btn" disabled={!unread} onClick={() => dispatch(markAllNotificationsRead())}>
              Mark all read
            </button>
          </div>
          {items.length ? (
            <NotificationList
              compact
              items={items.slice(0, 6)}
              onOpen={(n) => {
                dispatch(markNotificationRead(n.id));
                close();
              }}
            />
          ) : (
            <EmptyState title="You're all caught up" />
          )}
          <Link to="/notifications" className="dropdown__item dropdown__item--center" onClick={close}>
            View all
          </Link>
        </div>
      )}
    </div>
  );
}
