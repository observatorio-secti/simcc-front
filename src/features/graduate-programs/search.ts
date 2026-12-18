import { z } from 'zod';
import type {
  GraduateProgramSearch,
  GraduateProgramSortBy,
} from '@/entities/graduate-program/model';
import { productionRefParam } from '@/entities/production/links';
import {
  TERRITORY_CITY_FACET,
  TERRITORY_FACET_LIMIT,
} from '@/entities/territory/model';
import type { TerritorySelection } from '@/entities/territory/ui/territory-map';
import { CAPES_QUADRENNIALS } from '@/shared/lib/capes-quadrennials';
import {
  analyticsYearExtraParams,
  buildAnalyticsYearPatch,
  createListSearch,
  resolveAnalyticsYears,
  searchStringArrayParam,
} from '@/shared/lib/search-params';
import type { SortOption } from '@/shared/ui/sort-select';

export const GRADUATE_PROGRAM_SORT_VALUES = [
  'name',
  'acronym',
] as const satisfies readonly GraduateProgramSortBy[];

export const GRADUATE_PROGRAM_SORT_OPTIONS: readonly SortOption<GraduateProgramSortBy>[] =
  [
    { value: 'name', label: 'Nome', defaultOrder: 'asc' },
    { value: 'acronym', label: 'Sigla', defaultOrder: 'asc' },
  ];

export const GRADUATE_PROGRAM_FACETS = [
  'institution',
  'area',
  'modality',
  'type',
  'rating',
  'state',
  'city',
  'identity_territory',
  TERRITORY_CITY_FACET,
] as const;

export const GRADUATE_PROGRAM_FACET_ORDER = [
  'area',
  'rating',
  'type',
  'modality',
  'institution',
  'identity_territory',
  'city',
  'state',
] as const;

export type GraduateProgramViewMode = 'grid' | 'table';

/**
 * Motor de search params para `/pos-graduacao`:
 * valida URL com zod, limpa valores padrão e converte direto para a API v2.
 */
export const graduateProgramListSearch = createListSearch({
  sortBy: GRADUATE_PROGRAM_SORT_VALUES,
  defaultSortBy: 'name',
  defaultSortOrder: 'asc',
  defaultPerPage: 20,
  yearRange: false,
  filters: {
    institution_id: searchStringArrayParam(),
    area: searchStringArrayParam(),
    modality: searchStringArrayParam(),
    type: searchStringArrayParam(),
    rating: searchStringArrayParam(),
    state: searchStringArrayParam(),
    city: searchStringArrayParam(),
    identity_territory: searchStringArrayParam(),
    city_code: searchStringArrayParam(),
  },
  extra: {
    view: z.enum(['grid', 'table']).optional(),
  },
});

export type GraduateProgramListSearchState = z.output<
  typeof graduateProgramListSearch.schema
>;

export const GRADUATE_PROGRAM_MAP_PREVIEW_SIZE = 6;

/** Converte o estado validado da URL nos parâmetros de query da API v2. */
export function toGraduateProgramQueryParams(
  search: GraduateProgramListSearchState,
): GraduateProgramSearch {
  return {
    ...graduateProgramListSearch.toApiParams(search),
    facets: [...GRADUATE_PROGRAM_FACETS],
    // O limite vale por nível em `territory_city`: 100 traz os 27 territórios.
    facet_limit: TERRITORY_FACET_LIMIT,
  };
}

/** Query paginada para listar os programas do território ou município focado no mapa. */
export function toGraduateProgramMapPreviewQuery(
  search: GraduateProgramListSearchState,
  selection: TerritorySelection,
  page: number,
  perPage = GRADUATE_PROGRAM_MAP_PREVIEW_SIZE,
): GraduateProgramSearch {
  return {
    ...graduateProgramListSearch.toApiParams(search),
    ...(selection.kind === 'territory'
      ? { identity_territory: [selection.code], city_code: undefined }
      : { identity_territory: undefined, city_code: [selection.ibge] }),
    page,
    per_page: perPage,
  };
}

export const GRADUATE_PROGRAM_DETAIL_VIEW_MODES = ['grid', 'list'] as const;
export type GraduateProgramDetailViewMode =
  (typeof GRADUATE_PROGRAM_DETAIL_VIEW_MODES)[number];

export const GRADUATE_PROGRAM_DETAIL_TABS = [
  'researchers',
  'articles',
  'books',
  'technical',
  'reports',
  'guidance',
  'events',
  'projects',
  'students',
] as const;
export type GraduateProgramDetailTab =
  (typeof GRADUATE_PROGRAM_DETAIL_TABS)[number];

export const GRADUATE_PROGRAM_PRODUCTION_SORT_BY = [
  'year',
  'citations',
  'title',
] as const;
export type GraduateProgramProductionSortBy =
  (typeof GRADUATE_PROGRAM_PRODUCTION_SORT_BY)[number];

export const graduateProgramDetailSearch = createListSearch({
  sortBy: GRADUATE_PROGRAM_PRODUCTION_SORT_BY,
  defaultSortBy: 'year',
  defaultSortOrder: 'desc',
  defaultPerPage: 12,
  yearRange: true,
  extra: {
    tab: z.enum(GRADUATE_PROGRAM_DETAIL_TABS).optional().catch(undefined),
    view: z
      .enum(GRADUATE_PROGRAM_DETAIL_VIEW_MODES)
      .optional()
      .catch(undefined),
    production: productionRefParam,
    /** Seção "Análises" aberta (só então os gráficos buscam dados). */
    analises: z.literal(true).optional().catch(undefined),
    /** Filtra a aba de pesquisadores para exibir apenas perfis indexados no SIMCC. */
    only_linked: z.literal(true).optional().catch(undefined),
    ...analyticsYearExtraParams(),
    /** Marca que o usuário escolheu todo o histórico em "Análises". */
    analises_periodo: z.literal('all').optional().catch(undefined),
  },
});

export type GraduateProgramDetailSearch = z.output<
  typeof graduateProgramDetailSearch.schema
>;

/** Recorte padrão de "Análises": a quadrienal CAPES mais recente. */
export const DEFAULT_PROGRAM_ANALYTICS_QUADRENNIAL = CAPES_QUADRENNIALS[0]!;

type ProgramAnalyticsSearch = Pick<
  GraduateProgramDetailSearch,
  'analises_year_start' | 'analises_year_end' | 'analises_periodo'
>;

/**
 * Período de "Análises" do programa. Sem anos na URL, usa a quadrienal mais
 * recente; `analises_periodo=all` mostra todo o histórico.
 */
export function resolveProgramAnalyticsYears(search: ProgramAnalyticsSearch): {
  yearStart?: number;
  yearEnd?: number;
} {
  if (search.analises_periodo === 'all') return {};
  if (
    search.analises_year_start !== undefined ||
    search.analises_year_end !== undefined
  ) {
    return resolveAnalyticsYears(search);
  }
  return {
    yearStart: DEFAULT_PROGRAM_ANALYTICS_QUADRENNIAL.yearStart,
    yearEnd: DEFAULT_PROGRAM_ANALYTICS_QUADRENNIAL.yearEnd,
  };
}

/** Patch de URL para o período de "Análises"; o padrão não fica na URL. */
export function buildProgramAnalyticsYearPatch(next: {
  yearStart?: number;
  yearEnd?: number;
}): ProgramAnalyticsSearch {
  if (next.yearStart === undefined && next.yearEnd === undefined) {
    return {
      analises_year_start: undefined,
      analises_year_end: undefined,
      analises_periodo: 'all',
    };
  }
  const patch = buildAnalyticsYearPatch(next);
  const isDefault =
    patch.analises_year_start ===
      DEFAULT_PROGRAM_ANALYTICS_QUADRENNIAL.yearStart &&
    patch.analises_year_end === DEFAULT_PROGRAM_ANALYTICS_QUADRENNIAL.yearEnd;
  return isDefault
    ? {
        analises_year_start: undefined,
        analises_year_end: undefined,
        analises_periodo: undefined,
      }
    : { ...patch, analises_periodo: undefined };
}
