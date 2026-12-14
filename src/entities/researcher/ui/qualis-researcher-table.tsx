import { useState, type ReactNode } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { qualisColor } from '@/shared/lib/design-tokens';
import { Dot } from '@/shared/ui/badge';
import { EmptyState } from '@/shared/ui/empty-state';
import { Pagination } from '@/shared/ui/pagination';
import { SectionError } from '@/shared/ui/section-error';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';
import type { ResearcherSearch } from '../model';
import { researcherListQueryOptions } from '../queries';
import { ResearcherRef } from './researcher-ref';

type SortBy = NonNullable<ResearcherSearch['sort_by']>;
type SortOrder = 'asc' | 'desc';

/** Escopo da tabela: o programa ou a instituição aberta. */
export type QualisTableScope = Pick<
  ResearcherSearch,
  'graduate_program_id' | 'institution_id'
>;

interface QualisColumn {
  /** Chave em `qualis_counts.by_qualis`. */
  key: string;
  sortBy: SortBy;
  label: string;
  /** Valor para `qualisColor` (bolinha). */
  colorKey: string;
}

const QUALIS_COLUMNS: readonly QualisColumn[] = [
  { key: 'A1', sortBy: 'qualis_a1', label: 'A1', colorKey: 'A1' },
  { key: 'A2', sortBy: 'qualis_a2', label: 'A2', colorKey: 'A2' },
  { key: 'A3', sortBy: 'qualis_a3', label: 'A3', colorKey: 'A3' },
  { key: 'A4', sortBy: 'qualis_a4', label: 'A4', colorKey: 'A4' },
  { key: 'B1', sortBy: 'qualis_b1', label: 'B1', colorKey: 'B1' },
  { key: 'B2', sortBy: 'qualis_b2', label: 'B2', colorKey: 'B2' },
  { key: 'B3', sortBy: 'qualis_b3', label: 'B3', colorKey: 'B3' },
  { key: 'B4', sortBy: 'qualis_b4', label: 'B4', colorKey: 'B4' },
  { key: 'C', sortBy: 'qualis_c', label: 'C', colorKey: 'C' },
  {
    key: 'not_rated',
    sortBy: 'qualis_not_rated',
    label: 'Sem Qualis',
    colorKey: 'SQ',
  },
];

const countFormatter = new Intl.NumberFormat('pt-BR');

export interface QualisResearcherTableProps {
  scope: QualisTableScope;
  yearStart?: number;
  yearEnd?: number;
  perPage?: number;
}

/**
 * Artigos de cada docente por estrato Qualis, com total e citações
 * (`/v2/researcher?include=qualis_counts`). Ordenação e paginação no servidor.
 */
export function QualisResearcherTable({
  scope,
  yearStart,
  yearEnd,
  perPage = 10,
}: QualisResearcherTableProps) {
  const [sort, setSort] = useState<{ by: SortBy; order: SortOrder }>({
    by: 'articles',
    order: 'desc',
  });
  const [page, setPage] = useState(1);

  const periodKey = `${yearStart ?? ''}-${yearEnd ?? ''}`;
  const [prevPeriodKey, setPrevPeriodKey] = useState(periodKey);
  if (prevPeriodKey !== periodKey) {
    setPrevPeriodKey(periodKey);
    setPage(1);
  }

  const query = useQuery({
    ...researcherListQueryOptions({
      ...scope,
      ...(yearStart !== undefined ? { year_start: yearStart } : {}),
      ...(yearEnd !== undefined ? { year_end: yearEnd } : {}),
      include: ['qualis_counts'],
      sort_by: sort.by,
      sort_order: sort.order,
      page,
      per_page: perPage,
    }),
    placeholderData: keepPreviousData,
  });

  function toggleSort(by: SortBy) {
    setPage(1);
    setSort((current) =>
      current.by === by
        ? { by, order: current.order === 'desc' ? 'asc' : 'desc' }
        : { by, order: by === 'name' ? 'asc' : 'desc' },
    );
  }

  if (query.isPending) {
    return <Skeleton className="h-72 w-full" aria-label="Carregando tabela" />;
  }

  if (query.isError) {
    return (
      <SectionError error={query.error} onRetry={() => void query.refetch()} />
    );
  }

  const rows = query.data.data;
  if (rows.length === 0) {
    const hasYearFilter = yearStart !== undefined || yearEnd !== undefined;
    return (
      <EmptyState
        title="Nenhum docente com artigos"
        description={
          hasYearFilter
            ? 'Não há docentes com produções no período selecionado.'
            : 'Não há docentes listados neste recorte.'
        }
      />
    );
  }

  function header(by: SortBy, label: ReactNode, className?: string) {
    const active = sort.by === by;
    const SortIcon = sort.order === 'desc' ? ArrowDown : ArrowUp;
    return (
      <TableHead
        className={className}
        aria-sort={
          active ? (sort.order === 'desc' ? 'descending' : 'ascending') : 'none'
        }
      >
        <button
          type="button"
          onClick={() => toggleSort(by)}
          className={cn(
            'inline-flex cursor-pointer items-center gap-1 rounded-sm whitespace-nowrap hover:text-foreground',
            active && 'text-foreground',
          )}
        >
          {label}
          {active && <SortIcon className="size-3.5" aria-hidden />}
        </button>
      </TableHead>
    );
  }

  return (
    <div
      className="flex flex-col gap-3"
      aria-busy={query.isFetching || undefined}
    >
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {header('name', 'Docente', 'min-w-56')}
              {header('articles', 'Total', 'text-center')}
              {header('citations', 'Citações', 'border-r text-center')}
              {QUALIS_COLUMNS.map((column) =>
                header(
                  column.sortBy,
                  <span className="inline-flex items-center gap-1">
                    <Dot className={qualisColor(column.colorKey).bg} />
                    {column.label}
                  </span>,
                  'text-center',
                ),
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((researcher) => {
              const counts = researcher.qualis_counts;
              const byQualis = counts?.by_qualis ?? {};
              return (
                <TableRow key={researcher.id}>
                  <TableCell>
                    <ResearcherRef researcher={researcher} />
                  </TableCell>
                  <TableCell className="text-center font-semibold tabular-nums">
                    {countFormatter.format(counts?.total ?? 0)}
                  </TableCell>
                  <TableCell className="border-r text-center tabular-nums">
                    {countFormatter.format(counts?.citations ?? 0)}
                  </TableCell>
                  {QUALIS_COLUMNS.map((column) => {
                    const value = byQualis[column.key] ?? 0;
                    return (
                      <TableCell
                        key={column.key}
                        className={cn(
                          'text-center tabular-nums',
                          value === 0 && 'text-muted-foreground/60',
                        )}
                      >
                        {countFormatter.format(value)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {query.data.pagination && (
        <Pagination
          pagination={query.data.pagination}
          onPageChange={setPage}
          compact
        />
      )}
    </div>
  );
}
