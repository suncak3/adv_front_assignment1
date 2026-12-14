import { NotificationsPageContainer } from '@/features/notifications';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function NotificationsPage() {
  useDocumentTitle('Notifications');
  return (
    <>
      <PageHeader title="Notifications" />
      <NotificationsPageContainer />
    </>
  );
}
