import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.stubEnv('VITE_ADMIN_API_URL', 'https://api.test/simcc/admin/');
vi.stubEnv('VITE_IDP_URL', 'https://api.test/idp/');

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

const { idp } = await import('@/api/idp');
const { sessionStore } = await import('@/entities/session');
const { renderRoute } = await import('./render-route');
const { server } = await import('./msw/server');
const { simccV2Url } = await import('./msw/handlers');
const { adminHandlers, adminUrl } = await import('./msw/admin-handlers');
const { datasetHandlers } = await import('./msw/dataset');

import type { DatasetSpec } from '@/entities/dataset/model';

const URL_WITH_SPEC =
  '/exportar-dados?grain=researcher&columns=name~lattes_id~articles&format=csv';

async function signInAsAdmin() {
  server.use(...adminHandlers());
  await idp.exchangeCodeForTokens({ code: 'code-test', codeVerifier: 'v' });
  await sessionStore.ensureSession();
}

afterEach(() => {
  sessionStore.reset();
});

describe('/exportar-dados', () => {
  it('mostra a prévia (linhas e total) da spec que está na URL', async () => {
    const received: DatasetSpec[] = [];
    server.use(...datasetHandlers((spec) => received.push(spec)));
    await renderRoute(URL_WITH_SPEC);

    expect(
      await screen.findByText('Ana Maria Silva', undefined, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getByText('1.234')).toBeInTheDocument();
    expect(received.at(-1)).toMatchObject({
      grain: 'researcher',
      columns: ['name', 'lattes_id', 'articles'],
      filters: { collection: ['simcc'] },
    });
  });

  it('link do grão produção sem tipo usa artigos na prévia', async () => {
    const received: DatasetSpec[] = [];
    server.use(...datasetHandlers((spec) => received.push(spec)));
    await renderRoute('/exportar-dados?grain=production&columns=title~qualis');

    await waitFor(
      () =>
        expect(received.at(-1)).toMatchObject({
          grain: 'production',
          kind: 'article',
          columns: ['title', 'qualis'],
        }),
      { timeout: 3000 },
    );
  });

  it('monta a tabela a partir do zero: escolher o grão marca colunas e atualiza a URL', async () => {
    server.use(...datasetHandlers());
    const { router, user } = await renderRoute('/exportar-dados');

    await user.click(
      await screen.findByRole('radio', { name: /Pesquisadores/ }),
    );

    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        grain: 'researcher',
        columns: 'name~lattes_id',
      }),
    );
    expect(
      await screen.findByText('Ana Maria Silva', undefined, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/repete coautorias/)).toBeInTheDocument();
  });

  it('explica as coleções e só oferece colunas do grão', async () => {
    server.use(...datasetHandlers());
    await renderRoute(URL_WITH_SPEC);

    expect(await screen.findByText(/Obrigatória/)).toBeInTheDocument();
    expect(
      screen.getByText('Pesquisadores das instituições parceiras.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Bolsistas fornecidos pela Fapesb.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /ID Lattes/ })).toBeChecked();
    expect(
      screen.queryByRole('checkbox', { name: /Título/ }),
    ).not.toBeInTheDocument();
  });

  it('sem admin: aviso do Excel, card do Parquet, nota e nenhum botão Exportar', async () => {
    server.use(...datasetHandlers());
    await renderRoute(URL_WITH_SPEC);

    expect(
      await screen.findByText(
        'O Excel aceita até 100 mil linhas nesta exportação e fica lento com muitos dados. Para volumes grandes, use CSV ou Parquet.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Sobre o Parquet')).toBeInTheDocument();
    expect(screen.getByText(/enviar os dados para uma IA/)).toBeInTheDocument();
    expect(
      screen.getByText('Exportação disponível para administradores.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Exportar' }),
    ).not.toBeInTheDocument();
  });

  it('admin exporta e recebe link, linhas, tamanho, validade e botão de copiar', async () => {
    const bodies: unknown[] = [];
    server.use(
      ...datasetHandlers(),
      http.post(adminUrl('datasets/exports'), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({
          url: 'https://api.test/simcc/api/v2/datasets/exports/abc',
          file_name: 'pesquisadores.zip',
          format: 'csv',
          rows: 1234,
          size_bytes: 20480,
          expires_at: '2026-12-20T13:00:00Z',
          data_as_of: null,
        });
      }),
    );
    await signInAsAdmin();
    const { user } = await renderRoute(URL_WITH_SPEC);

    await user.click(await screen.findByRole('button', { name: 'Exportar' }));

    const link = await screen.findByRole('link', {
      name: /pesquisadores\.zip/,
    });
    expect(link).toHaveAttribute(
      'href',
      'https://api.test/simcc/api/v2/datasets/exports/abc',
    );
    expect(bodies[0]).toMatchObject({
      format: 'csv',
      spec: { grain: 'researcher', columns: ['name', 'lattes_id', 'articles'] },
    });
    const result = link.closest('[data-slot="dataset-export-result"]');
    expect(result).toHaveTextContent('1.234 linhas');
    expect(result).toHaveTextContent('20 KB');
    expect(result).toHaveTextContent(/válido até/);

    await user.click(screen.getByRole('button', { name: 'Copiar link' }));
    await expect(navigator.clipboard.readText()).resolves.toBe(
      'https://api.test/simcc/api/v2/datasets/exports/abc',
    );
  });

  it('mostra o erro da exportação sem esconder a prévia', async () => {
    server.use(
      ...datasetHandlers(),
      http.post(adminUrl('datasets/exports'), () =>
        HttpResponse.json(
          {
            error: {
              code: 'too_many_rows_for_xlsx',
              message: 'O XLSX aceita até 100 mil linhas. Use CSV ou Parquet.',
              details: [],
            },
          },
          { status: 422 },
        ),
      ),
    );
    await signInAsAdmin();
    const { user } = await renderRoute(
      '/exportar-dados?grain=researcher&columns=name',
    );

    await user.click(await screen.findByRole('button', { name: 'Exportar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O XLSX aceita até 100 mil linhas. Use CSV ou Parquet.',
    );
  });

  it('mostra o 422 da prévia de forma legível', async () => {
    server.use(
      http.post(simccV2Url('/datasets/preview'), () =>
        HttpResponse.json(
          {
            error: {
              code: 'invalid_column',
              message:
                'Coluna fora do catálogo: foo. Válidas: name, lattes_id.',
              details: [
                {
                  field: 'columns',
                  message: 'foo não vale no grão',
                  input: 'foo',
                },
              ],
            },
          },
          { status: 422 },
        ),
      ),
      ...datasetHandlers(),
    );
    await renderRoute('/exportar-dados?grain=researcher&columns=foo');

    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(
      within(alert).getByText('Esta configuração não é válida'),
    ).toBeInTheDocument();
    expect(alert).toHaveTextContent('Coluna fora do catálogo: foo.');
    expect(alert).toHaveTextContent('foo não vale no grão');
  });
});
