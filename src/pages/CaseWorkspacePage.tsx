import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { CaseSummaryContainer, selectCaseById, useCaseTitle } from '@/features/cases';
import { EvidencePanelContainer } from '@/features/evidence';
import { InvestigationPanelContainer } from '@/features/investigation';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

/**
 * Case workspace - composes three independent features on one screen.
 * The page acts as a mediator: a citation clicked inside the investigation feature
 * highlights the evidence item inside the evidence feature, although neither knows the other.
 */
export default function CaseWorkspacePage() {
  const { caseId = '' } = useParams();
  const title = useCaseTitle(caseId);
  const closed = useAppSelector((s) => selectCaseById(s, caseId)?.status === 'closed');
  const [highlighted, setHighlighted] = useState<string | null>(null);
  useDocumentTitle(title ?? 'Case');

  const onCitationClick = useCallback((evidenceId: string) => {
    setHighlighted(null);
    // reset first so clicking the same citation twice scrolls again
    requestAnimationFrame(() => setHighlighted(evidenceId));
  }, []);

  return (
    <>
      <PageHeader
        title={title ?? 'Case'}
        subtitle={
          <>
            <Link to="/cases">Cases</Link> / {caseId}
          </>
        }
      />
      <div className="workspace">
        <div className="workspace__main">
          <CaseSummaryContainer caseId={caseId} />
          <InvestigationPanelContainer caseId={caseId} onCitationClick={onCitationClick} canRun={!closed} />
        </div>
        <div className="workspace__side">
          <EvidencePanelContainer caseId={caseId} highlightedId={highlighted} readOnly={closed} />
        </div>
      </div>
    </>
  );
}
