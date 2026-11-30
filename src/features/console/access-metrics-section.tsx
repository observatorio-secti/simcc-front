import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Calendar,
  Eye,
  Globe,
  MousePointerClick,
  UserPlus,
} from 'lucide-react';
import {
  aggregateAnalytics,
  formatAnalyticsPeriod,
  type ConsoleOverviewSearch,
} from '@/entities/analytics/model';
import { analyticsMetricsQueryOptions } from '@/entities/analytics/queries';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { SectionError } from '@/shared/ui/section-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatCard } from '@/shared/ui/stat-card';
import { AccessTrafficChart } from './access-traffic-chart';
import { PageViewsCard } from './page-views-card';

const numberFormat = new Intl.NumberFormat('pt-BR');

export interface AccessMetricsSectionProps {
  search: ConsoleOverviewSearch;
  onSearchChange: (
    patch: Partial<ConsoleOverviewSearch>,
    options?: { resetPage?: boolean },
  ) => void;
}

function MetricsLoadingSkeleton() {
  return (
    <div
      className="flex flex-col gap-4"
      aria-busy="true"
      aria-label="Carregando métricas de acesso"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <StatCard
            key={index}
            title={<Skeleton className="h-4 w-24" />}
            loading
          />
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-72" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[260px] w-full" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-3.5 w-56" />
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((__, row) => (
                <Skeleton key={row} className="h-6 w-full" />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/** Bloco de estatísticas de acesso do GA4 exibido na visão geral do console. */
export function AccessMetricsSection({
  search,
  onSearchChange,
}: AccessMetricsSectionProps) {
  const metricsQuery = useQuery(analyticsMetricsQueryOptions());

  const dashboard = useMemo(
    () => (metricsQuery.data ? aggregateAnalytics(metricsQuery.data) : null),
    [metricsQuery.data],
  );

  const periodLabel = dashboard
    ? formatAnalyticsPeriod(dashboard.startDate, dashboard.endDate)
    : 'Últimos 30 dias';

  return (
    <section
      aria-labelledby="console-analytics"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="console-analytics" className="text-base font-medium">
          Métricas de acesso
        </h2>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="size-3.5" aria-hidden />
          {periodLabel}
        </span>
      </div>

      {metricsQuery.isPending ? (
        <MetricsLoadingSkeleton />
      ) : metricsQuery.isError ? (
        <SectionError
          title="Não foi possível carregar as métricas de acesso"
          error={metricsQuery.error}
          onRetry={() => void metricsQuery.refetch()}
        />
      ) : dashboard ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Visualizações"
              icon={Eye}
              value={dashboard.totalPageViews}
              caption={`Média diária de ${numberFormat.format(dashboard.avgDailyPageViews)} páginas`}
            />
            <StatCard
              title="Sessões"
              icon={Activity}
              value={dashboard.totalSessions}
              caption="Visitas totais no período"
            />
            <StatCard
              title="Novos visitantes"
              icon={UserPlus}
              value={dashboard.totalNewUsers}
              caption="Primeiro acesso ao site"
            />
            <StatCard
              title="Interações totais"
              icon={MousePointerClick}
              value={dashboard.totalEvents}
              caption="Ações registradas na plataforma"
            />
          </div>

          <AccessTrafficChart data={dashboard.dailyTrends} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Principais origens geográficas
                </CardTitle>
                <CardDescription>
                  Distribuição percentual por visualizações de página.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {dashboard.topCountries.length === 0 ? (
                  <EmptyState
                    icon={Globe}
                    title="Sem dados geográficos"
                    description="Nenhuma visualização por país registrada no período."
                    className="py-6"
                  />
                ) : (
                  <ul className="flex flex-col gap-3.5">
                    {dashboard.topCountries.slice(0, 5).map((item) => (
                      <li
                        key={item.country}
                        className="flex flex-col gap-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground">
                            {item.country}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            <strong className="font-semibold text-foreground">
                              {numberFormat.format(item.pageViews)}
                            </strong>{' '}
                            ({item.percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-sm bg-muted">
                          <div
                            className="h-full rounded-sm bg-eng-blue"
                            style={{
                              width: `${Math.max(4, Math.min(100, item.percentage))}%`,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Ações mais frequentes
                </CardTitle>
                <CardDescription>
                  Interações de navegação e engajamento registradas.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {dashboard.eventBreakdown.length === 0 ? (
                  <EmptyState
                    icon={MousePointerClick}
                    title="Sem ações registradas"
                    description="Nenhum evento contabilizado no período."
                    className="py-6"
                  />
                ) : (
                  <ul className="flex flex-col gap-2.5">
                    {dashboard.eventBreakdown.slice(0, 5).map((item) => (
                      <li
                        key={item.eventName}
                        className="flex items-center justify-between gap-3 rounded-md border bg-background px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="truncate font-medium text-foreground">
                            {item.eventLabel}
                          </span>
                          <span className="truncate font-mono text-[11px] text-muted-foreground">
                            {item.eventName}
                          </span>
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          <span className="block font-semibold text-foreground">
                            {numberFormat.format(item.count)}
                          </span>
                          <span className="block text-[11px] text-muted-foreground">
                            {item.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      <PageViewsCard search={search} onSearchChange={onSearchChange} />
    </section>
  );
}
