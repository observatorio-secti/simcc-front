import { z } from 'zod';
import { PRODUCTION_KINDS } from '@/entities/production/model';
import {
  DATASET_FORMATS,
  DATASET_GRAINS,
  DATASET_LIST_FILTERS,
  DEFAULT_COLLECTION,
  type DatasetCollection,
  type DatasetFilters,
  type DatasetSpec,
} from './model';

// Spec ↔ search params de `/exportar-dados` (ADR 0002 e 0015). A mesma
// conversão serve à rota do construtor e ao link do bloco `dataset` da MarIA.
//
// Listas viram um texto só, separado por `~` (`columns=name~lattes_id`):
// a URL fica curta e o `~` não é escapado. A vírgula não serve, porque
// nomes de área do CNPq a contêm ("Linguística, Letras e Artes").

const LIST_SEPARATOR = '~';

/** Texto da URL (o router pode entregar número, ex.: `city_code=2927408`). */
const textParam = z
  .union([z.string(), z.number()])
  .transform(String)
  .optional()
  .catch(undefined);

const yearParam = z.coerce
  .number()
  .int()
  .min(1900)
  .max(2100)
  .optional()
  .catch(undefined);

export const datasetSearchSchema = z.object({
  grain: z.enum(DATASET_GRAINS).optional().catch(undefined),
  kind: z.enum(PRODUCTION_KINDS).optional().catch(undefined),
  columns: textParam,
  collection: textParam,
  institution_id: textParam,
  graduate_program_id: textParam,
  research_group_id: textParam,
  city_code: textParam,
  identity_territory: textParam,
  graduation: textParam,
  area: textParam,
  modality: textParam,
  qualis: textParam,
  year_start: yearParam,
  year_end: yearParam,
  sort_by: textParam,
  sort_order: z.enum(['asc', 'desc']).optional().catch(undefined),
  // Preferência de arquivo; não faz parte da spec.
  format: z.enum(DATASET_FORMATS).optional().catch(undefined),
});

export type DatasetSearch = z.output<typeof datasetSearchSchema>;

/** Lista de um search param de texto ("a~b" → ["a", "b"]). */
export function parseList(value: string | undefined): string[] {
  return value ? value.split(LIST_SEPARATOR).filter(Boolean) : [];
}

/** Lista para a URL; vazia vira `undefined` (o parâmetro some). */
export function formatList(values: readonly string[]): string | undefined {
  return values.length > 0 ? values.join(LIST_SEPARATOR) : undefined;
}

const COLLECTIONS: readonly DatasetCollection[] = ['simcc', 'fomento'];

/** Coleções da URL; sem valor válido, o padrão do backend (`simcc`). */
export function searchCollections(search: DatasetSearch): DatasetCollection[] {
  const values = parseList(search.collection).filter(
    (value): value is DatasetCollection =>
      COLLECTIONS.some((collection) => collection === value),
  );
  return values.length > 0 ? values : [...DEFAULT_COLLECTION];
}

/** Filtros da URL, só os preenchidos. */
export function searchFilters(search: DatasetSearch): DatasetFilters {
  const filters: DatasetFilters = { collection: searchCollections(search) };
  for (const key of DATASET_LIST_FILTERS) {
    const values = parseList(search[key]);
    if (values.length > 0) filters[key] = values;
  }
  return filters;
}

/**
 * Spec completa da URL, ou `null` enquanto faltam grão, colunas ou (no grão
 * `production`) o tipo. O backend valida o resto.
 */
export function searchToSpec(search: DatasetSearch): DatasetSpec | null {
  const columns = parseList(search.columns);
  const { grain, kind } = search;
  if (!grain || columns.length === 0) return null;
  if (grain === 'production' && !kind) return null;

  const spec: DatasetSpec = {
    grain,
    columns,
    filters: searchFilters(search),
  };
  if (grain === 'production') spec.kind = kind;
  if (search.year_start != null || search.year_end != null) {
    spec.window = {
      ...(search.year_start != null && { year_start: search.year_start }),
      ...(search.year_end != null && { year_end: search.year_end }),
    };
  }
  if (search.sort_by && columns.includes(search.sort_by)) {
    spec.sort = { key: search.sort_by, order: search.sort_order ?? 'desc' };
  }
  return spec;
}

/** Search params de uma spec; o que é padrão (`simcc`, `desc`) não vai à URL. */
export function specToSearch(spec: DatasetSpec): DatasetSearch {
  const filters = spec.filters ?? {};
  const collection = filters.collection ?? [...DEFAULT_COLLECTION];
  const isDefaultCollection =
    collection.length === DEFAULT_COLLECTION.length &&
    collection.every((value, index) => value === DEFAULT_COLLECTION[index]);

  const search: DatasetSearch = {
    grain: spec.grain,
    ...(spec.kind && { kind: spec.kind }),
    columns: formatList(spec.columns),
    ...(!isDefaultCollection && { collection: formatList(collection) }),
  };
  for (const key of DATASET_LIST_FILTERS) {
    const text = formatList(filters[key] ?? []);
    if (text) search[key] = text;
  }
  if (spec.window?.year_start != null) {
    search.year_start = spec.window.year_start;
  }
  if (spec.window?.year_end != null) search.year_end = spec.window.year_end;
  if (spec.sort) {
    search.sort_by = spec.sort.key;
    if (spec.sort.order !== 'desc') search.sort_order = spec.sort.order;
  }
  return search;
}
