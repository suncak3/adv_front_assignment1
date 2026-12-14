import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { AnalyticsDashboardContainer } from '@/features/analytics';
import { selectCurrentUser } from '@/features/auth';
import { RecentCasesWidget } from '@/features/cases';
import { selectActiveRunCount } from '@/features/investigation';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const user = useAppSelector(selectCurrentUser);
  const activeRuns = useAppSelector(selectActiveRunCount);

  return (
    <>
      <PageHeader
        title={`Good to see you, ${user?.fullName.split(' ')[0] ?? ''}`}
        subtitle={
          activeRuns > 0 ? (
            <>
              {activeRuns} investigation run(s) in progress - <Link to="/runs">follow the agents</Link>
            </>
          ) : (
            'Overview of investigations and multi-agent reasoning quality'
          )
        }
      />
      {/* refreshKey: analytics refetches when the number of active runs changes (a run finished or started) */}
      <AnalyticsDashboardContainer refreshKey={activeRuns} />
      <RecentCasesWidget />
    </>
  );
}
