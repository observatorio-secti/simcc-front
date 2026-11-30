import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { v2Fixtures } from '@/test/msw/fixtures';
import { simccV2Url } from '@/test/msw/handlers';
import { renderRoute } from '@/test/render-route';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

const INSTITUTION_ID = '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90';

/** Registra as chamadas que só a seção de análises faz. */
function analyticsSpy() {
  const calls = {
    terms: [] as URLSearchParams[],
    qualisCounts: [] as URLSearchParams[],
    magazineFacet: [] as URLSearchParams[],
    scholarships: [] as URLSearchParams[],
  };
  const researcherFixture = v2Fixtures['/researcher'];
  const handlers = [
    http.get(simccV2Url('/metrics/terms'), ({ request }) => {
      calls.terms.push(new URL(request.url).searchParams);
      return HttpResponse.json(v2Fixtures['/metrics/terms']);
    }),
    http.get(simccV2Url('/researcher'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (params.getAll('include').includes('qualis_counts')) {
        calls.qualisCounts.push(params);
        return HttpResponse.json({
          ...researcherFixture,
          data: researcherFixture.data.map((researcher) => ({
            ...researcher,
            qualis_counts: {
              by_qualis: { A1: 3, B1: 1 },
              total: 4,
              citations: 25,
            },
          })),
        });
      }
      return HttpResponse.json(researcherFixture);
    }),
    http.get(simccV2Url('/production/article'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (params.getAll('facets').includes('magazine_name')) {
        calls.magazineFacet.push(params);
        return HttpResponse.json({
          ...v2Fixtures['/production/article'],
          facets: {
            magazine_name: {
              param: 'magazine_name',
              total: 1,
              items: [
                {
                  value: 'Revista Exemplo',
                  label: 'Revista Exemplo',
                  count: 7,
                },
              ],
            },
          },
        });
      }
      return HttpResponse.json(v2Fixtures['/production/article']);
    }),
    http.get(simccV2Url('/scholarship'), ({ request }) => {
      calls.scholarships.push(new URL(request.url).searchParams);
      return HttpResponse.json({ ...v2Fixtures['/scholarship'], facets: {} });
    }),
  ];
  return { calls, handlers };
}

describe('Análises no detalhe de programa e instituição (T14)', () => {
  it('programa: recolhida não busca nada; ao expandir busca e grava na URL', async () => {
    const { calls, handlers } = analyticsSpy();
    const { router, user } = await renderRoute('/pos-graduacao/prog-1', {
      handlers,
    });

    const expand = await screen.findByRole('button', {
      name: 'Ver análises do programa',
    });
    // O botão não tem texto visível sob a seta: só o nome acessível.
    expect(expand).toHaveTextContent('');
    expect(expand).toHaveAttribute('aria-expanded', 'false');
    expect(calls.terms).toHaveLength(0);
    expect(calls.qualisCounts).toHaveLength(0);
    expect(calls.magazineFacet).toHaveLength(0);

    await user.click(expand);

    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ analises: true });
    });
    await waitFor(() => {
      expect(calls.terms.length).toBeGreaterThan(0);
      expect(calls.qualisCounts.length).toBeGreaterThan(0);
      expect(calls.magazineFacet.length).toBeGreaterThan(0);
      expect(calls.scholarships.length).toBeGreaterThan(0);
    });
    expect(calls.terms[0]!.getAll('graduate_program_id')).toEqual(['prog-1']);
    expect(calls.terms[0]!.getAll('source_type')).toEqual(['article']);
    expect(calls.qualisCounts[0]!.get('sort_by')).toBe('articles');

    expect(
      await screen.findByRole('img', { name: /nuvem de palavras/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText('educação')).toBeInTheDocument();
    expect(await screen.findByText('Revista Exemplo')).toBeInTheDocument();

    // Bolsas sem dados saem da grade; Grandes áreas ocupa a linha inteira
    // (ou também some, se a fixture não tiver a faceta).
    expect(
      screen.queryByRole('heading', { name: 'Bolsas de produtividade' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Recolher' }));
    await waitFor(() => {
      expect(router.state.location.search).not.toHaveProperty('analises');
    });
  });

  it('programa: ?analises=true abre a seção já expandida', async () => {
    const { calls, handlers } = analyticsSpy();
    await renderRoute('/pos-graduacao/prog-1?analises=true', { handlers });

    expect(
      await screen.findByRole('heading', {
        name: 'Artigos por docente e estrato Qualis',
      }),
    ).toBeInTheDocument();
    await waitFor(() => expect(calls.terms.length).toBeGreaterThan(0));
  });

  it('instituição: sem o gráfico de bolsas e sem chamar /scholarship', async () => {
    const { calls, handlers } = analyticsSpy();
    const { user } = await renderRoute(`/instituicoes/${INSTITUTION_ID}`, {
      handlers,
    });

    expect(calls.terms).toHaveLength(0);
    await user.click(
      screen.getByRole('button', { name: 'Ver análises da instituição' }),
    );

    await waitFor(() => expect(calls.terms.length).toBeGreaterThan(0));
    expect(calls.terms[0]!.getAll('institution_id')).toEqual([INSTITUTION_ID]);
    expect(
      await screen.findByRole('heading', {
        name: 'Artigos por docente e estrato Qualis',
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Bolsas de produtividade' }),
    ).not.toBeInTheDocument();
    expect(calls.scholarships).toHaveLength(0);
  });
});
