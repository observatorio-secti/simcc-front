import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { exportDataset } from '@/api/admin';
import { simcc, unwrap } from '@/api/simcc';
import type { DatasetSpec } from './model';

/** Chaves de cache do construtor de tabelas. */
export const datasetKeys = {
  all: ['dataset'] as const,
  catalog: () => ['dataset', 'catalog'] as const,
  preview: (spec: DatasetSpec) => ['dataset', 'preview', spec] as const,
};

/** Catálogo de grãos, colunas, filtros e formatos (`GET /v2/datasets/catalog`). */
export function datasetCatalogQueryOptions() {
  return queryOptions({
    queryKey: datasetKeys.catalog(),
    queryFn: async ({ signal }) =>
      (await unwrap(simcc.GET('/datasets/catalog', { signal }))).data,
    staleTime: 60 * 60 * 1000,
  });
}

/** Prévia da tabela: até 50 linhas e o total (`POST /v2/datasets/preview`). */
export function datasetPreviewQueryOptions(spec: DatasetSpec) {
  return queryOptions({
    queryKey: datasetKeys.preview(spec),
    queryFn: async ({ signal }) =>
      (await unwrap(simcc.POST('/datasets/preview', { body: spec, signal })))
        .data,
  });
}

/** Gera o arquivo pela API de admin (só admin; ADR 0015). */
export function datasetExportMutationOptions() {
  return mutationOptions({
    mutationKey: ['dataset', 'export'],
    mutationFn: exportDataset,
  });
}
