import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import {
  ANALYTICS_PAGES_PAGE_SIZE,
  ANALYTICS_SYSTEM_OPTIONS,
  analyticsPagesParams,
  analyticsSystemLabel,
  resolveConsoleOverviewSearch,
  type AnalyticsSystem,
  type ConsoleOverviewSearch,
} from '@/entities/analytics/model';
import { analyticsPagesQueryOptions } from '@/entities/analytics/queries';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { Pagination } from '@/shared/ui/pagination';
import { SectionError } from '@/shared/ui/section-error';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';

const numberFormat = new Intl.NumberFormat('pt-BR');

export interface PageViewsCardProps {
  search: ConsoleOverviewSearch;
  onSearchChange: (
    patch: Partial<ConsoleOverviewSearch>,
    options?: { resetPage?: boolean },
  ) => void;
}

/** Tabela paginada de visualizações por caminho e sistema (`GET /v2/analytics/pages`). */
export function PageViewsCard({ search, onSearchChange }: PageViewsCardProps) {
  const { system, page } = resolveConsoleOverviewSearch(search);
  const query = useQuery({
    ...analyticsPagesQueryOptions(analyticsPagesParams(search)),
    placeholderData: keepPreviousData,
  });

  const systemLabel = analyticsSystemLabel(system);
  const items = query.data?.data ?? [];
  const totalItems = query.data?.total ?? 0;
  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / ANALYTICS_PAGES_PAGE_SIZE),
  );

  return (
    <Card>
      <CardHeader className="gap-4 sm:flex sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle className="text-base">Páginas mais acessadas</CardTitle>
          <CardDescription>
            Visualizações por caminho nos últimos 30 dias.
          </CardDescription>
        </div>
        <CardAction className="flex items-center gap-2 self-start sm:self-end">
          <label
            htmlFor="analytics-system"
            className="text-xs font-medium text-muted-foreground"
          >
            Sistema
          </label>
          <Select
            value={system}
            onValueChange={(value) =>
              onSearchChange(
                { system: value as AnalyticsSystem },
                { resetPage: true },
              )
            }
          >
            <SelectTrigger
              id="analytics-system"
              aria-label="Sistema"
              size="sm"
              className="w-36"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {ANALYTICS_SYSTEM_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {query.isPending ? (
          <div
            className="flex flex-col gap-2.5"
            aria-busy="true"
            aria-label="Carregando visualizações por página"
          >
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : query.isError ? (
          <SectionError
            title="Não foi possível carregar as visualizações por página"
            error={query.error}
            onRetry={() => void query.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Nenhuma visualização registrada"
            description={
              page > 1
                ? `A página ${page} não possui caminhos para ${systemLabel}.`
                : `Nenhuma visualização registrada para ${systemLabel} no período.`
            }
            action={
              page > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    onSearchChange({ page: 1 }, { resetPage: false })
                  }
                >
                  Voltar para a página 1
                </Button>
              ) : undefined
            }
            className="py-6"
          />
        ) : (
          <Table
            aria-label={`Visualizações por página · ${systemLabel}`}
            aria-busy={query.isFetching || undefined}
          >
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Página</TableHead>
                <TableHead scope="col" className="text-right">
                  Visualizações
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(({ page_path, page_views }) => (
                <TableRow key={page_path}>
                  <TableCell className="font-mono text-xs break-all sm:text-sm">
                    {page_path}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {numberFormat.format(page_views)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {query.data && totalItems > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            perPage={ANALYTICS_PAGES_PAGE_SIZE}
            onPageChange={(nextPage) =>
              onSearchChange({ page: nextPage }, { resetPage: false })
            }
            disabled={query.isFetching}
          />
        )}
      </CardContent>
    </Card>
  );
}
