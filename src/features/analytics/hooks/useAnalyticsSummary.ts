import { useInject } from '@/core/di';
import { useAsync } from '@/shared/hooks';
import { AnalyticsApiToken } from '../api/analyticsApi';

export function useAnalyticsSummary(days: number, refreshKey: unknown = 0) {
  const api = useInject(AnalyticsApiToken);
  return useAsync(() => api.getSummary(days), [api, days, refreshKey]);
}
