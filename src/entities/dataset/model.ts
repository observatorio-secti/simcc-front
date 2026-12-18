import type { Schema } from '@/api/types';

// Construtor de tabelas (ADR 0015). Tipos do contrato gerado da v2.

export type DatasetSpec = Schema<'DatasetSpec'>;
export type DatasetFilters = NonNullable<DatasetSpec['filters']>;
export type DatasetCatalog = Schema<'DatasetCatalog'>;
export type DatasetCatalogGrain = Schema<'CatalogGrain'>;
export type DatasetCatalogColumn = Schema<'CatalogColumn'>;
export type DatasetCatalogFilter = Schema<'CatalogFilter'>;
export type DatasetCatalogFormat = Schema<'CatalogFormat'>;
export type DatasetPreview = Schema<'DatasetPreview'>;
export type DatasetColumnRef = Schema<'DatasetColumnRef'>;
export type DatasetGrain = DatasetSpec['grain'];
export type DatasetFormat = Schema<'CatalogFormat'>['key'];
export type DatasetCollection = NonNullable<
  DatasetFilters['collection']
>[number];

export const DATASET_GRAINS = [
  'researcher',
  'graduate_program',
  'institution',
  'research_group',
  'production',
] as const satisfies readonly DatasetGrain[];

export const DATASET_FORMATS = [
  'xlsx',
  'csv',
  'parquet',
] as const satisfies readonly DatasetFormat[];

/** Filtros em lista, na ordem em que aparecem na tela. */
export const DATASET_LIST_FILTERS = [
  'institution_id',
  'graduate_program_id',
  'research_group_id',
  'city_code',
  'identity_territory',
  'graduation',
  'area',
  'modality',
  'qualis',
] as const satisfies readonly (keyof DatasetFilters)[];

export type DatasetListFilter = (typeof DATASET_LIST_FILTERS)[number];

export const DEFAULT_COLLECTION: readonly DatasetCollection[] = ['simcc'];

/** Colunas que valem para o grão (e o tipo, no grão `production`). */
export function columnsForGrain(
  catalog: DatasetCatalog,
  grain: DatasetGrain,
  kind?: string | null,
): DatasetCatalogColumn[] {
  return catalog.columns.filter(
    (column) =>
      column.grains.includes(grain) &&
      (grain !== 'production' ||
        (column.kinds ?? []).length === 0 ||
        (kind != null && column.kinds?.some((value) => value === kind))),
  );
}
