import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { academicCountQueryOptions } from '@/entities/academic/queries';
import { adminCountQueryOptions } from '@/entities/admin/queries';
import {
  analyticsPagesParams,
  consoleOverviewSearchSchema,
} from '@/entities/analytics/model';
import {
  analyticsMetricsQueryOptions,
  analyticsPagesQueryOptions,
} from '@/entities/analytics/queries';
import { latestEtlRunQueryOptions } from '@/entities/etl/queries';
import { ConsoleOverviewPage } from '@/features/console/overview-page';

export const Route = createFileRoute('/console/')({
  validateSearch: consoleOverviewSearchSchema,
  search: {
    middlewares: [stripSearchParams({ system: 'simcc', page: 1 })],
  },
  loaderDeps: ({ search }) => ({ search }),
  // Pré-carrega sem bloquear: cada bloco da visão geral trata o próprio erro.
  loader: ({ context: { queryClient }, deps }) => {
    void queryClient.prefetchQuery(analyticsMetricsQueryOptions());
    void queryClient.prefetchQuery(
      analyticsPagesQueryOptions(analyticsPagesParams(deps.search)),
    );
    void queryClient.prefetchQuery(latestEtlRunQueryOptions());
    void queryClient.prefetchQuery(academicCountQueryOptions.institutions());
    void queryClient.prefetchQuery(academicCountQueryOptions.researchers());
    void queryClient.prefetchQuery(academicCountQueryOptions.collections());
    void queryClient.prefetchQuery(adminCountQueryOptions());
  },
  component: ConsoleOverviewRoute,
});

function ConsoleOverviewRoute() {
  const search = Route.useSearch();
  return <ConsoleOverviewPage search={search} />;
}
