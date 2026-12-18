import {
  columnsForGrain,
  type DatasetCatalog,
  type DatasetGrain,
} from '@/entities/dataset/model';
import {
  formatList,
  parseList,
  type DatasetSearch,
} from '@/entities/dataset/search';
import type { ProductionKind } from '@/entities/production/model';

// Regras do construtor sobre os search params. Funções puras: devolvem o
// trecho da URL que muda.

export type SearchPatch = Partial<DatasetSearch>;

/** Colunas pré-marcadas ao escolher um grão: os primeiros atributos. */
const DEFAULT_COLUMN_COUNT = 3;

/**
 * Ajusta a URL ao grão e ao tipo: tira colunas, ordenação e filtros que não
 * valem mais. Sem colunas válidas, marca as primeiras do grão.
 */
export function reconcile(
  search: DatasetSearch,
  catalog: DatasetCatalog,
): SearchPatch {
  const { grain } = search;
  if (!grain) return {};
  const kind = grain === 'production' ? (search.kind ?? 'article') : undefined;
  const available = columnsForGrain(catalog, grain, kind);
  const valid = new Set(available.map((column) => column.key));

  let columns = parseList(search.columns).filter((key) => valid.has(key));
  if (columns.length === 0) {
    columns = available
      .filter((column) => column.role === 'attribute')
      .slice(0, DEFAULT_COLUMN_COUNT)
      .map((column) => column.key);
  }
  const sortValid = search.sort_by != null && columns.includes(search.sort_by);

  return {
    kind,
    columns: formatList(columns),
    sort_by: sortValid ? search.sort_by : undefined,
    sort_order: sortValid ? search.sort_order : undefined,
    qualis:
      grain === 'production' && kind === 'article' ? search.qualis : undefined,
  };
}

export function selectGrain(
  search: DatasetSearch,
  catalog: DatasetCatalog,
  grain: DatasetGrain,
): SearchPatch {
  const next = { ...search, grain };
  return { grain, ...reconcile(next, catalog) };
}

export function selectKind(
  search: DatasetSearch,
  catalog: DatasetCatalog,
  kind: ProductionKind,
): SearchPatch {
  return reconcile({ ...search, kind }, catalog);
}

export function toggleColumn(search: DatasetSearch, key: string): SearchPatch {
  const columns = parseList(search.columns);
  const next = columns.includes(key)
    ? columns.filter((value) => value !== key)
    : [...columns, key];
  const sortValid = search.sort_by != null && next.includes(search.sort_by);
  return {
    columns: formatList(next),
    sort_by: sortValid ? search.sort_by : undefined,
    sort_order: sortValid ? search.sort_order : undefined,
  };
}

/** Colunas do catálogo agrupadas por `group`, na ordem do catálogo. */
export function groupColumns<T extends { group: string }>(
  columns: readonly T[],
): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const column of columns) {
    const list = groups.get(column.group) ?? [];
    list.push(column);
    groups.set(column.group, list);
  }
  return [...groups];
}
