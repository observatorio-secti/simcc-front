import { describe, expect, it } from 'vitest';
import { datasetCatalogFixture } from '@/test/msw/dataset';
import {
  selectGrain,
  selectKind,
  toggleColumn,
} from '@/features/dataset-builder/builder-state';

describe('builder-state', () => {
  it('ao escolher o grão sem colunas, marca os primeiros atributos dele', () => {
    const patch = selectGrain({}, datasetCatalogFixture, 'researcher');
    expect(patch).toMatchObject({
      grain: 'researcher',
      columns: 'name~lattes_id',
    });
  });

  it('ao trocar o grão, tira colunas, ordenação e Qualis que não valem', () => {
    const patch = selectGrain(
      {
        grain: 'production',
        kind: 'article',
        columns: 'title~qualis~year',
        sort_by: 'qualis',
        qualis: 'A1',
      },
      datasetCatalogFixture,
      'researcher',
    );
    expect(patch.kind).toBeUndefined();
    expect(patch.sort_by).toBeUndefined();
    expect(patch.qualis).toBeUndefined();
    expect(patch.columns).toBe('name~lattes_id');
  });

  it('em production, o tipo define as colunas e o filtro Qualis', () => {
    const patch = selectKind(
      {
        grain: 'production',
        kind: 'article',
        columns: 'title~qualis',
        qualis: 'A1',
      },
      datasetCatalogFixture,
      'book',
    );
    expect(patch).toMatchObject({ kind: 'book', columns: 'title' });
    expect(patch.qualis).toBeUndefined();
  });

  it('alterna colunas na ordem do clique e solta a ordenação da que saiu', () => {
    const added = toggleColumn(
      { columns: 'name', sort_by: 'name' },
      'articles',
    );
    expect(added.columns).toBe('name~articles');
    const removed = toggleColumn(
      { columns: 'name~articles', sort_by: 'articles' },
      'articles',
    );
    expect(removed).toMatchObject({ columns: 'name', sort_by: undefined });
  });
});
