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
import { AREA_COLORS, areaKey } from '@/shared/lib/design-tokens';
import {
  AnalyticsGrid,
  type AnalyticsSlot,
  type AnalyticsSlotStatus,
} from '@/shared/ui/analytics-grid';
import { BarList, type BarListItem } from '@/shared/ui/bar-list';
import { EmptyState } from '@/shared/ui/empty-state';
import { TermCloudSvg } from '@/shared/ui/term-cloud';
import { productionListQueryOptions } from '../queries';
import { productionTermsQueryOptions } from '../terms-queries';

/** Recorte das análises: um programa ou uma instituição. */
export interface AnalyticsScope {
  graduate_program_id?: string[];
  institution_id?: string[];
}

/** Bolsas já agregadas (ex.: `scholarships` do detalhe da instituição). */
export interface ScholarshipBreakdownEntry {
  modality?: string | null;
  researchers: number;
}

export interface ScopeAnalyticsGridProps {
  scope: AnalyticsScope;
  /**
   * Bolsas por modalidade já carregadas pela tela. Sem isso, a grade busca a
   * faceta `modality` de `/v2/scholarship` no escopo.
   */
  scholarshipBreakdown?: readonly ScholarshipBreakdownEntry[];
  /** Docentes distintos com bolsa (ex.: `counts.scholarship_holders`). */
  scholarshipHolders?: number;
}

export const SCOPE_ANALYTICS_CHART_COUNT = 5;

const TERMS_LIMIT = 50;
const FACET_LIMIT = 10;

/**
 * Gráficos de agregados do escopo, calculados pela v2 (ADR 0014): termos,
 * periódicos, grandes áreas, bolsas e a tabela Qualis × docente. Montar este
 * componente dispara as requisições: por isso ele só entra na tela quando a
 * seção de análises é aberta.
 */
export function ScopeAnalyticsGrid({
  scope,
  scholarshipBreakdown,
  scholarshipHolders,
}: ScopeAnalyticsGridProps) {
  const termsQuery = useQuery(
    productionTermsQueryOptions({
      ...scope,
      source_type: ['article'],
      limit: TERMS_LIMIT,
    }),
  );
  const magazinesQuery = useQuery(
    productionListQueryOptions('article', {
      ...scope,
      per_page: 1,
      facets: ['magazine_name'],
      facet_limit: FACET_LIMIT,
    }),
  );
  const areasQuery = useQuery(
    researcherListQueryOptions({
      ...scope,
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
    enabled: scholarshipBreakdown === undefined,
  });

  const terms = termsQuery.data?.data ?? [];
  const magazineItems = facetBarItems(
    magazinesQuery.data?.facets?.magazine_name?.items,
  );
  const areaFacet = areasQuery.data?.facets?.area;
  const areaItems = (areaFacet?.items ?? []).map(areaBarItem);
  const scholarshipItems = scholarshipBreakdown
    ? breakdownBarItems(scholarshipBreakdown)
    : (scholarshipsQuery.data?.facets?.modality?.items ?? []).map((item) =>
        scholarshipBarItem(
          item.value ?? 'sem-modalidade',
          item.label ?? item.value,
          item.count,
        ),
      );

  const modalityFacet = scholarshipsQuery.data?.facets?.modality;
  const holders =
    scholarshipHolders ??
    modalityFacet?.covered ??
    scholarshipItems.reduce((total, item) => total + item.value, 0);
  const researchersInScope = areasQuery.data?.pagination?.total_items;

  const rows: AnalyticsSlot[][] = [
    [
      {
        key: 'terms',
        title: 'Temas dos artigos',
        description: 'Palavras mais frequentes nos títulos',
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
        description: 'Periódicos com mais artigos publicados',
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
          ? `${areaFacet.covered.toLocaleString('pt-BR')} docentes; um docente pode ter mais de uma área`
          : 'Área do conhecimento dos docentes',
        span: 6,
        ...slotState(areasQuery, areaItems.length),
        content: <BarList items={areaItems} ariaLabel="Grandes áreas" />,
      },
      {
        key: 'scholarships',
        title: 'Bolsas de produtividade',
        description: 'Docentes por modalidade e nível',
        span: 6,
        ...(scholarshipBreakdown
          ? { status: scholarshipItems.length > 0 ? 'ready' : 'empty' }
          : slotState(scholarshipsQuery, scholarshipItems.length)),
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
        description: 'Clique no cabeçalho de uma coluna para ordenar',
        span: 12,
        status: 'ready',
        content: <QualisResearcherTable scope={scope} />,
      },
    ],
  ];

  return (
    <AnalyticsGrid
      rows={rows}
      emptyState={
        <EmptyState
          icon={BarChart3}
          title="Sem dados para analisar"
          description="Ainda não há produções ou docentes neste recorte."
        />
      }
    />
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

function breakdownBarItems(
  breakdown: readonly ScholarshipBreakdownEntry[],
): BarListItem[] {
  return [...breakdown]
    .filter((item) => item.researchers > 0)
    .sort((a, b) => b.researchers - a.researchers)
    .slice(0, FACET_LIMIT)
    .map((item, index) =>
      scholarshipBarItem(
        `${item.modality ?? 'sem-modalidade'}-${index}`,
        item.modality,
        item.researchers,
      ),
    );
}
