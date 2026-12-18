import { useState, type ReactNode } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import type { FacetItem } from '@/api/types';
import { researcherListQueryOptions } from '@/entities/researcher/queries';
import { QualisResearcherTable } from '@/entities/researcher/ui/qualis-researcher-table';
import {
  formatScholarshipModalityShort,
  scholarshipModalityColor,
} from '@/entities/scholarship/model';
import { scholarshipListQueryOptions } from '@/entities/scholarship/queries';
import {
  ALL_PERIOD_PRESET,
  CAPES_QUADRENNIALS,
  formatAnalyticsPeriodLabel,
} from '@/shared/lib/capes-quadrennials';
import { AREA_COLORS, areaKey } from '@/shared/lib/design-tokens';
import {
  AnalyticsGrid,
  type AnalyticsSlot,
  type AnalyticsSlotStatus,
} from '@/shared/ui/analytics-grid';
import { BarList, type BarListItem } from '@/shared/ui/bar-list';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { TermCloudSvg } from '@/shared/ui/term-cloud';
import { YearFilter } from '@/shared/ui/year-filter';
import { productionListQueryOptions } from '../queries';
import { productionTermsQueryOptions } from '../terms-queries';

/** Recorte das análises: um programa ou uma instituição. */
export interface AnalyticsScope {
  graduate_program_id?: string[];
  institution_id?: string[];
}

export interface ScopeAnalyticsGridProps {
  scope: AnalyticsScope;
  /** Mostra o gráfico de bolsas de produtividade (padrão: `true`). */
  showScholarships?: boolean;
  yearStart?: number;
  yearEnd?: number;
  /** Aviso exibido logo abaixo do filtro de período. */
  periodNotice?: ReactNode;
  onYearChange?: (next: { yearStart?: number; yearEnd?: number }) => void;
}

const TERMS_LIMIT = 50;
const FACET_LIMIT = 10;
const ANALYTICS_PRESETS = [...CAPES_QUADRENNIALS, ALL_PERIOD_PRESET] as const;

/**
 * Gráficos de agregados do escopo, calculados pela v2 (ADR 0014): termos,
 * periódicos, grandes áreas, bolsas e a tabela Qualis × docente. Montar este
 * componente dispara as requisições: por isso ele só entra na tela quando a
 * seção de análises é aberta.
 */
export function ScopeAnalyticsGrid({
  scope,
  showScholarships = true,
  yearStart,
  yearEnd,
  periodNotice,
  onYearChange,
}: ScopeAnalyticsGridProps) {
  const [localRange, setLocalRange] = useState<{
    yearStart?: number;
    yearEnd?: number;
  }>({});
  const effectiveYearStart = onYearChange ? yearStart : localRange.yearStart;
  const effectiveYearEnd = onYearChange ? yearEnd : localRange.yearEnd;
  const handleYearChange = onYearChange ?? setLocalRange;
  const hasYearFilter =
    effectiveYearStart !== undefined || effectiveYearEnd !== undefined;

  const yearParams = {
    ...(effectiveYearStart !== undefined
      ? { year_start: effectiveYearStart }
      : {}),
    ...(effectiveYearEnd !== undefined ? { year_end: effectiveYearEnd } : {}),
  };

  const termsQuery = useQuery(
    productionTermsQueryOptions({
      ...scope,
      ...yearParams,
      source_type: ['article'],
      limit: TERMS_LIMIT,
    }),
  );
  const magazinesQuery = useQuery(
    productionListQueryOptions('article', {
      ...scope,
      ...yearParams,
      per_page: 1,
      facets: ['magazine_name'],
      facet_limit: FACET_LIMIT,
    }),
  );
  const areasQuery = useQuery(
    researcherListQueryOptions({
      ...scope,
      ...yearParams,
      per_page: 1,
      facets: ['area'],
      facet_limit: FACET_LIMIT,
    }),
  );
  const scholarshipsQuery = useQuery({
    ...scholarshipListQueryOptions({
      ...scope,
      per_page: 1,
      facets: ['modality'],
      facet_limit: FACET_LIMIT,
    }),
    enabled: showScholarships,
  });

  const terms = termsQuery.data?.data ?? [];
  const magazineItems = facetBarItems(
    magazinesQuery.data?.facets?.magazine_name?.items,
  );
  const areaFacet = areasQuery.data?.facets?.area;
  const areaItems = (areaFacet?.items ?? []).map(areaBarItem);
  const scholarshipItems = (
    scholarshipsQuery.data?.facets?.modality?.items ?? []
  ).map((item) =>
    scholarshipBarItem(
      item.value ?? 'sem-modalidade',
      item.label ?? item.value,
      item.count,
    ),
  );

  const modalityFacet = scholarshipsQuery.data?.facets?.modality;
  const holders =
    modalityFacet?.covered ??
    scholarshipItems.reduce((total, item) => total + item.value, 0);
  const researchersInScope = areasQuery.data?.pagination?.total_items;

  const rows: AnalyticsSlot[][] = [
    [
      {
        key: 'terms',
        title: 'Temas dos artigos',
        description: hasYearFilter
          ? 'Palavras mais frequentes nos títulos no período selecionado'
          : 'Palavras mais frequentes nos títulos',
        span: 7,
        ...slotState(termsQuery, terms.length),
        content: (
          <TermCloudSvg
            terms={terms}
            maxTerms={TERMS_LIMIT}
            width={560}
            height={300}
            ariaLabel="Nuvem de palavras mais frequentes nos títulos dos artigos"
          />
        ),
      },
      {
        key: 'magazines',
        title: 'Principais periódicos',
        description: hasYearFilter
          ? 'Periódicos com mais artigos publicados no período selecionado'
          : 'Periódicos com mais artigos publicados',
        span: 5,
        ...slotState(magazinesQuery, magazineItems.length),
        content: (
          <BarList items={magazineItems} ariaLabel="Principais periódicos" />
        ),
      },
    ],
    [
      {
        key: 'areas',
        title: 'Grandes áreas',
        description: areaFacet?.covered
          ? `${areaFacet.covered.toLocaleString('pt-BR')} docentes${hasYearFilter ? ' com produção no período' : ''}; um docente pode ter mais de uma área`
          : hasYearFilter
            ? 'Área do conhecimento dos docentes com produção no período'
            : 'Área do conhecimento dos docentes',
        span: 6,
        ...slotState(areasQuery, areaItems.length),
        content: <BarList items={areaItems} ariaLabel="Grandes áreas" />,
      },
      {
        key: 'scholarships',
        title: 'Bolsas de produtividade',
        description: hasYearFilter
          ? 'Retrato atual do programa (não varia por ano)'
          : 'Docentes por modalidade e nível',
        span: 6,
        ...(showScholarships
          ? slotState(scholarshipsQuery, scholarshipItems.length)
          : { status: 'empty' as const }),
        content: (
          <div className="flex flex-col gap-4">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-3xl font-semibold tracking-tight tabular-nums">
                {holders.toLocaleString('pt-BR')}
              </span>
              <span className="text-sm text-muted-foreground">
                {researchersInScope
                  ? `de ${researchersInScope.toLocaleString('pt-BR')} docentes têm bolsa de produtividade`
                  : 'docentes com bolsa de produtividade'}
              </span>
            </p>
            <BarList
              items={scholarshipItems}
              ariaLabel="Bolsas de produtividade por modalidade"
            />
          </div>
        ),
      },
    ],
    [
      {
        key: 'qualis',
        title: 'Artigos por docente e estrato Qualis',
        description: hasYearFilter
          ? 'Contagem filtrada pelo período selecionado; clique no cabeçalho de uma coluna para ordenar'
          : 'Clique no cabeçalho de uma coluna para ordenar',
        span: 12,
        status: 'ready',
        content: (
          <QualisResearcherTable
            scope={scope}
            yearStart={effectiveYearStart}
            yearEnd={effectiveYearEnd}
          />
        ),
      },
    ],
  ];

  const periodLabel = formatAnalyticsPeriodLabel(
    effectiveYearStart,
    effectiveYearEnd,
  );

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Período da análise:{' '}
              <span className="text-foreground">{periodLabel}</span>
            </p>
          </div>
          <YearFilter
            yearStart={effectiveYearStart}
            yearEnd={effectiveYearEnd}
            allowClearToAll
            presets={ANALYTICS_PRESETS}
            layout="inline"
            onChange={handleYearChange}
          />
        </div>
      </Card>

      {periodNotice}

      <AnalyticsGrid
        rows={rows}
        emptyState={
          <EmptyState
            icon={BarChart3}
            title="Sem dados para analisar"
            description={
              hasYearFilter
                ? 'Não encontramos produções ou docentes no período selecionado.'
                : 'Ainda não há produções ou docentes neste recorte.'
            }
          />
        }
      />
    </div>
  );
}

function slotState(
  query: Pick<UseQueryResult, 'isPending' | 'isError' | 'error' | 'refetch'>,
  itemCount: number,
): { status: AnalyticsSlotStatus; error?: unknown; onRetry?: () => void } {
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      error: query.error,
      onRetry: () => void query.refetch(),
    };
  }
  return { status: itemCount > 0 ? 'ready' : 'empty' };
}

function facetBarItems(items: readonly FacetItem[] | undefined): BarListItem[] {
  return (items ?? []).map((item, index) => ({
    key: item.value ?? `item-${index}`,
    label: item.label || item.value || 'Não informado',
    value: item.count,
  }));
}

function areaBarItem(item: FacetItem): BarListItem {
  const key = areaKey(item.value);
  return {
    key: item.value ?? 'nao-informado',
    label: key
      ? AREA_COLORS[key].label
      : item.label || item.value || 'Não informado',
    value: item.count,
    barClassName: key ? AREA_COLORS[key].bg : undefined,
  };
}

function scholarshipBarItem(
  key: string,
  modality: string | null | undefined,
  value: number,
): BarListItem {
  return {
    key,
    label: formatScholarshipModalityShort(modality),
    value,
    barClassName: scholarshipModalityColor(modality).bg,
  };
}
