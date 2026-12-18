import { describe, expect, it } from 'vitest';
import type { DatasetSpec } from './model';
import {
  datasetSearchSchema,
  formatList,
  parseList,
  searchToSpec,
  specToSearch,
} from './search';
import { datasetSpecSchema } from './spec-schema';

const researcherSpec: DatasetSpec = {
  grain: 'researcher',
  columns: ['name', 'lattes_id', 'articles_a1'],
  filters: {
    collection: ['simcc', 'fomento'],
    graduate_program_id: ['p-1', 'p-2'],
    area: ['Linguística, Letras e Artes'],
  },
  window: { year_start: 2021, year_end: 2024 },
  sort: { key: 'articles_a1', order: 'asc' },
};

describe('serializador da spec', () => {
  it('ida e volta mantém a spec', () => {
    const search = specToSearch(researcherSpec);
    expect(searchToSpec(datasetSearchSchema.parse(search))).toEqual(
      researcherSpec,
    );
  });

  it('ida e volta no grão production, com tipo e ordem padrão', () => {
    const spec: DatasetSpec = {
      grain: 'production',
      kind: 'article',
      columns: ['title', 'year'],
      filters: { collection: ['simcc'], qualis: ['A1', 'SQ'] },
      window: { year_start: 2020 },
      sort: { key: 'year', order: 'desc' },
    };
    const search = specToSearch(spec);
    expect(search).not.toHaveProperty('sort_order');
    expect(search).not.toHaveProperty('collection');
    expect(searchToSpec(datasetSearchSchema.parse(search))).toEqual(spec);
  });

  it('mantém a URL curta: lista com ~ e sem o que é padrão', () => {
    const search = specToSearch({
      grain: 'institution',
      columns: ['name', 'members_total'],
    });
    expect(search).toEqual({
      grain: 'institution',
      columns: 'name~members_total',
    });
  });

  it('aceita número vindo do router (city_code) e ignora valores inválidos', () => {
    const parsed = datasetSearchSchema.parse({
      grain: 'researcher',
      city_code: 2927408,
      year_start: 'abc',
      kind: 'nada',
    });
    expect(parsed.city_code).toBe('2927408');
    expect(parsed.year_start).toBeUndefined();
    expect(parsed.kind).toBeUndefined();
  });

  it('só devolve spec com grão, colunas e (em production) tipo', () => {
    expect(searchToSpec({})).toBeNull();
    expect(searchToSpec({ grain: 'researcher' })).toBeNull();
    expect(searchToSpec({ grain: 'production', columns: 'title' })).toBeNull();
  });

  it('descarta a ordenação cuja coluna não está na spec', () => {
    const spec = searchToSpec({
      grain: 'researcher',
      columns: 'name',
      sort_by: 'articles',
    });
    expect(spec?.sort).toBeUndefined();
  });

  it('lista vazia some da URL', () => {
    expect(formatList([])).toBeUndefined();
    expect(parseList(undefined)).toEqual([]);
    expect(parseList('a~b')).toEqual(['a', 'b']);
  });
});

describe('datasetSpecSchema', () => {
  it('aceita a spec do bloco e recusa grão desconhecido', () => {
    expect(datasetSpecSchema.safeParse(researcherSpec).success).toBe(true);
    expect(
      datasetSpecSchema.safeParse({ ...researcherSpec, grain: 'x' }).success,
    ).toBe(false);
    expect(
      datasetSpecSchema.safeParse({ ...researcherSpec, columns: [] }).success,
    ).toBe(false);
  });
});
