import { CasesListContainer } from '@/features/cases';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function CasesPage() {
  useDocumentTitle('Cases');
  return (
    <>
      <PageHeader
        eyebrow="Workspace · Case files"
        title="Cases"
        subtitle="Each case carries one working hypothesis. The agent team tests it against the evidence you attach."
      />
      <CasesListContainer />
    </>
  );
}
