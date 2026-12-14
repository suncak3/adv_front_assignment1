import { CasesListContainer } from '@/features/cases';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function CasesPage() {
  useDocumentTitle('Cases');
  return (
    <>
      <PageHeader title="Investigation cases" subtitle="Each case has a hypothesis that the agent team verifies against evidence" />
      <CasesListContainer />
    </>
  );
}
