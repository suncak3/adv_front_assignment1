import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { AsyncView, Button, Card } from '@/shared/ui';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  selectAllNotifications,
  selectNotificationsLoad,
  selectUnreadCount,
} from '../model/notificationsSlice';
import { NotificationList } from '../ui/NotificationList';

export function NotificationsPageContainer() {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectAllNotifications);
  const unread = useAppSelector(selectUnreadCount);
  const load = useAppSelector(selectNotificationsLoad);
  const [onlyUnread, setOnlyUnread] = useState(false);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const visible = onlyUnread ? items.filter((n) => !n.read) : items;

  return (
    <Card
      title={`Inbox (${unread} unread)`}
      actions={
        <>
          <label className="checkbox">
            <input type="checkbox" checked={onlyUnread} onChange={(e) => setOnlyUnread(e.target.checked)} /> Unread only
          </label>
          <Button size="sm" variant="secondary" disabled={!unread} onClick={() => dispatch(markAllNotificationsRead())}>
            Mark all read
          </Button>
        </>
      }
    >
      <AsyncView
        status={load.status}
        error={load.error}
        isEmpty={visible.length === 0}
        emptyTitle="No notifications"
        onRetry={() => dispatch(fetchNotifications())}
      >
        <NotificationList items={visible} onOpen={(n) => dispatch(markNotificationRead(n.id))} />
      </AsyncView>
    </Card>
  );
}
