import { RunsOverviewContainer } from '@/features/investigation';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function RunsPage() {
  useDocumentTitle('Agent runs');
  return (
    <>
      <PageHeader eyebrow="Workspace · Agent runs" title="Agent runs" subtitle="History of multi-agent investigations across all cases" />
      <RunsOverviewContainer />
    </>
  );
}
