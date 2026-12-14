import { ProfileContainer } from '@/features/auth';
import { useDocumentTitle } from '@/shared/hooks';
import { Card, PageHeader } from '@/shared/ui';

export default function ProfilePage() {
  useDocumentTitle('Profile');
  return (
    <>
      <PageHeader title="Profile" />
      <Card>
        <ProfileContainer />
      </Card>
    </>
  );
}
