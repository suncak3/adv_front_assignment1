import { SettingsContainer } from '@/features/settings';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function SettingsPage() {
  useDocumentTitle('Settings');
  return (
    <>
      <PageHeader eyebrow="Account · Preferences" title="Settings" subtitle="Preferences are stored locally in this browser" />
      <SettingsContainer />
    </>
  );
}
