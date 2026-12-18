import { QueryClient } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@/api/errors';
import { datasetHandlers } from '@/test/msw/dataset';
import { simccV2Url } from '@/test/msw/handlers';
import { server } from '@/test/msw/server';
import type { DatasetSpec } from '@/entities/dataset/model';
import {
  datasetCatalogQueryOptions,
  datasetKeys,
  datasetPreviewQueryOptions,
} from '@/entities/dataset/queries';

const spec: DatasetSpec = { grain: 'researcher', columns: ['name'] };

describe('dataset queries', () => {
  it('keys padronizadas', () => {
    expect(datasetKeys.catalog()).toEqual(['dataset', 'catalog']);
    expect(datasetKeys.preview(spec)).toEqual(['dataset', 'preview', spec]);
  });

  it('catálogo devolve o corpo sem o envelope', async () => {
    server.use(...datasetHandlers());
    const catalog = await new QueryClient().fetchQuery(
      datasetCatalogQueryOptions(),
    );
    expect(catalog.grains.map((grain) => grain.key)).toContain('researcher');
  });

  it('prévia envia a spec no corpo do POST', async () => {
    const received: DatasetSpec[] = [];
    server.use(...datasetHandlers((value) => received.push(value)));
    const preview = await new QueryClient().fetchQuery(
      datasetPreviewQueryOptions(spec),
    );
    expect(received).toEqual([spec]);
    expect(preview.total_rows).toBe(1234);
  });

  it('prévia rejeita com ApiError no 422', async () => {
    server.use(
      http.post(simccV2Url('/datasets/preview'), () =>
        HttpResponse.json(
          {
            error: {
              code: 'invalid_column',
              message: 'Coluna inválida: foo. Válidas: name.',
              details: [],
            },
          },
          { status: 422 },
        ),
      ),
    );
    const error = await new QueryClient()
      .fetchQuery(datasetPreviewQueryOptions(spec))
      .catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, code: 'invalid_column' });
  });
});
