import { EvidenceExplorerContainer } from '@/features/explorer';
import { useDocumentTitle } from '@/shared/hooks';
import { PerfProfiler } from '@/shared/perf';
import { PageHeader } from '@/shared/ui';

export default function ExplorerPage() {
  useDocumentTitle('Evidence explorer');
  return (
    <>
      <PageHeader
        eyebrow="Workspace · Evidence archive"
        title="Evidence explorer"
        subtitle="Every evidence item across active and historical investigations. Search, filter and flag items to reuse them in new cases."
      />
      <PerfProfiler id="EvidenceExplorer">
        <EvidenceExplorerContainer />
      </PerfProfiler>
    </>
  );
}
