import type { HttpClient } from '@/core/http';
import { createToken } from '@/core/di';
import type { AnalyticsSummaryDto } from '@/shared/api/contracts';

export interface AnalyticsApi {
  getSummary(days: number): Promise<AnalyticsSummaryDto>;
}

export const createAnalyticsApi = (http: HttpClient): AnalyticsApi => ({
  getSummary: (days) => http.get('/analytics/summary', { days }),
});

/**
 * DI token: analytics is read-only, screen-local data, so instead of Redux the feature
 * receives its API through the injector and keeps the result in component state.
 */
export const AnalyticsApiToken = createToken<AnalyticsApi>('AnalyticsApi');
