import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { AnalyticsDashboardContainer } from '@/features/analytics';
import { selectCurrentUser } from '@/features/auth';
import { RecentCasesWidget } from '@/features/cases';
import { selectActiveRunCount } from '@/features/investigation';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function DashboardPage() {
  useDocumentTitle('Overview');
  const user = useAppSelector(selectCurrentUser);
  const activeRuns = useAppSelector(selectActiveRunCount);

  return (
    <>
      <PageHeader
        eyebrow={`Overview · ${user?.organization ?? ''}`}
        title="Investigations at a glance"
        subtitle={
          activeRuns > 0 ? (
            <>
              {activeRuns} agent run{activeRuns > 1 ? 's are' : ' is'} in progress. <Link to="/runs">Follow the agents</Link>
            </>
          ) : (
            'Caseload, evidence base and how well the agents’ conclusions are supported.'
          )
        }
      />
      {/* refreshKey: analytics refetches when the number of active runs changes (a run finished or started) */}
      <AnalyticsDashboardContainer refreshKey={activeRuns} />
      <RecentCasesWidget />
    </>
  );
}
