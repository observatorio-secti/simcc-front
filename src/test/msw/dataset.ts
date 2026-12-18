import { http, HttpResponse } from 'msw';
import type { DatasetPreview, DatasetSpec } from '@/entities/dataset/model';
import { datasetCatalogFixture } from './dataset-catalog';
import { simccV2Url } from './handlers';
export { datasetCatalogFixture };

// Catálogo e prévia simulados do construtor de tabelas (`/v2/datasets/*`).

export function datasetPreviewFor(spec: DatasetSpec): DatasetPreview {
  const labels = new Map(
    datasetCatalogFixture.columns.map((column) => [column.key, column]),
  );
  return {
    spec,
    columns: spec.columns.map((key) => ({
      key,
      label: labels.get(key)?.label ?? key,
      type: labels.get(key)?.type ?? 'string',
    })),
    rows: [
      { name: 'Ana Maria Silva', lattes_id: '1234567890123456', articles: 12 },
      { name: 'Bruno Costa', lattes_id: '6543210987654321', articles: 3 },
    ],
    total_rows: 1234,
    notices: ['Somar linhas repete produções em coautoria.'],
  };
}

/** Handlers do catálogo e da prévia; `onPreview` registra cada spec recebida. */
export function datasetHandlers(onPreview?: (spec: DatasetSpec) => void) {
  return [
    http.get(simccV2Url('/datasets/catalog'), () =>
      HttpResponse.json({ data: datasetCatalogFixture, meta: {} }),
    ),
    http.post(simccV2Url('/datasets/preview'), async ({ request }) => {
      const spec = (await request.json()) as DatasetSpec;
      onPreview?.(spec);
      return HttpResponse.json({ data: datasetPreviewFor(spec), meta: {} });
    }),
    http.get(simccV2Url('/institution'), () =>
      HttpResponse.json({
        data: [
          {
            id: '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90',
            name: 'Universidade Federal da Bahia',
            acronym: 'UFBA',
          },
        ],
        pagination: {
          page: 1,
          per_page: 100,
          total_items: 1,
          total_pages: 1,
          has_next: false,
          has_prev: false,
        },
        meta: {},
      }),
    ),
    http.get(simccV2Url('/graduate-program'), () =>
      HttpResponse.json({
        data: [],
        pagination: {
          page: 1,
          per_page: 30,
          total_items: 0,
          total_pages: 0,
          has_next: false,
          has_prev: false,
        },
        meta: {},
      }),
    ),
  ];
}
