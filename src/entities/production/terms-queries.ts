import { queryOptions } from '@tanstack/react-query';
import { simcc, unwrap } from '@/api/simcc';
import type { QueryOf, ResponseOf } from '@/api/types';

/** Filtros de `/v2/metrics/terms`. A v2 exige ao menos um escopo. */
export type ProductionTermsQuery = NonNullable<QueryOf<'/metrics/terms'>>;
export type ProductionTermsResponse = ResponseOf<'/metrics/terms'>;
export type ProductionTerm = ProductionTermsResponse['data'][number];

export const productionTermsKeys = {
  terms: (query: ProductionTermsQuery) =>
    ['production', 'terms', query] as const,
};

/**
 * Termos mais frequentes nos títulos das produções do escopo (nuvem de
 * palavras). Sem `source_type`, a v2 soma os 12 tipos de produção.
 */
export function productionTermsQueryOptions(query: ProductionTermsQuery) {
  return queryOptions({
    queryKey: productionTermsKeys.terms(query),
    queryFn: ({ signal }) =>
      unwrap(simcc.GET('/metrics/terms', { params: { query }, signal })),
  });
}
