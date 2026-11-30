import { queryOptions } from '@tanstack/react-query';
import { simcc, unwrap } from '@/api/simcc';
import type { AnalyticsPagesQuery, AnalyticsQuery } from './model';

const ANALYTICS_STALE_TIME_MS = 5 * 60 * 1000;

export const analyticsKeys = {
  all: ['analytics'] as const,
  metrics: (params: AnalyticsQuery = {}) =>
    ['analytics', 'metrics', params] as const,
  pages: (params: AnalyticsPagesQuery = {}) =>
    ['analytics', 'pages', params] as const,
};

/** Métricas consolidadas do GA4 (`GET /v2/analytics`). */
export function analyticsMetricsQueryOptions(params: AnalyticsQuery = {}) {
  return queryOptions({
    queryKey: analyticsKeys.metrics(params),
    queryFn: ({ signal }) =>
      unwrap(
        simcc.GET('/analytics', {
          params: { query: params },
          signal,
        }),
      ),
    staleTime: ANALYTICS_STALE_TIME_MS,
  });
}

/** Visualizações por caminho e sistema no GA4 (`GET /v2/analytics/pages`). */
export function analyticsPagesQueryOptions(params: AnalyticsPagesQuery = {}) {
  return queryOptions({
    queryKey: analyticsKeys.pages(params),
    queryFn: ({ signal }) =>
      unwrap(
        simcc.GET('/analytics/pages', {
          params: { query: params },
          signal,
        }),
      ),
    staleTime: ANALYTICS_STALE_TIME_MS,
  });
}
