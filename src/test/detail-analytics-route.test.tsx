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
    areaFacet: [] as URLSearchParams[],
    magazineFacet: [] as URLSearchParams[],
    scholarships: [] as URLSearchParams[],
    articleMetrics: [] as URLSearchParams[],
  };
  const researcherFixture = v2Fixtures['/researcher'];
  const handlers = [
    http.get(simccV2Url('/metrics/terms'), ({ request }) => {
      calls.terms.push(new URL(request.url).searchParams);
      return HttpResponse.json(v2Fixtures['/metrics/terms']);
    }),
    http.get(simccV2Url('/metrics/production/article'), ({ request }) => {
      calls.articleMetrics.push(new URL(request.url).searchParams);
      return HttpResponse.json({
        ...v2Fixtures['/metrics/production/{kind}'],
        kind: 'article',
      });
    }),
    http.get(simccV2Url('/researcher'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (params.getAll('facets').includes('area')) {
        calls.areaFacet.push(params);
      }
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
    // Padrão: quadrienal CAPES mais recente, sem gravar anos na URL.
    expect(calls.terms[0]!.get('year_start')).toBe('2025');
    expect(calls.terms[0]!.get('year_end')).toBe('2028');
    expect(calls.qualisCounts[0]!.get('year_start')).toBe('2025');
    expect(calls.qualisCounts[0]!.get('sort_by')).toBe('articles');
    expect(router.state.location.search).not.toHaveProperty(
      'analises_year_start',
    );
    expect(
      screen.getByText('2025–2028 (Quadrienal CAPES)'),
    ).toBeInTheDocument();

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

  it('programa: aplica quadrienal CAPES em Análises, grava na URL e preserva bolsas sem filtro de ano', async () => {
    const { calls, handlers } = analyticsSpy();
    const { router, user } = await renderRoute(
      '/pos-graduacao/prog-1?analises=true',
      {
        handlers,
      },
    );

    await waitFor(() => expect(calls.terms.length).toBeGreaterThan(0));

    await user.click(screen.getByRole('button', { name: '2021–2024' }));

    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({
        analises: true,
        analises_year_start: 2021,
        analises_year_end: 2024,
      });
    });

    await waitFor(() => {
      expect(calls.terms.at(-1)?.get('year_start')).toBe('2021');
      expect(calls.terms.at(-1)?.get('year_end')).toBe('2024');
      expect(calls.magazineFacet.at(-1)?.get('year_start')).toBe('2021');
      expect(calls.magazineFacet.at(-1)?.get('year_end')).toBe('2024');
      expect(calls.areaFacet.at(-1)?.get('year_start')).toBe('2021');
      expect(calls.areaFacet.at(-1)?.get('year_end')).toBe('2024');
      expect(calls.qualisCounts.at(-1)?.get('year_start')).toBe('2021');
      expect(calls.qualisCounts.at(-1)?.get('year_end')).toBe('2024');
    });

    // /scholarship não suporta year_start/year_end e não deve recebê-los.
    for (const params of calls.scholarships) {
      expect(params.get('year_start')).toBeNull();
      expect(params.get('year_end')).toBeNull();
    }

    expect(
      screen.getByText('2021–2024 (Quadrienal CAPES)'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Todo o período' }));
    await waitFor(() => {
      expect(router.state.location.search).not.toHaveProperty(
        'analises_year_start',
      );
      expect(router.state.location.search).not.toHaveProperty(
        'analises_year_end',
      );
      expect(router.state.location.search).toMatchObject({
        analises_periodo: 'all',
      });
    });
    await waitFor(() => {
      expect(calls.terms.at(-1)?.get('year_start')).toBeNull();
      expect(calls.terms.at(-1)?.get('year_end')).toBeNull();
    });

    // Voltar à quadrienal padrão limpa a URL.
    await user.click(screen.getByRole('button', { name: '2025–2028' }));
    await waitFor(() => {
      expect(router.state.location.search).not.toHaveProperty(
        'analises_periodo',
      );
      expect(router.state.location.search).not.toHaveProperty(
        'analises_year_start',
      );
    });
    expect(
      await screen.findByText('2025–2028 (Quadrienal CAPES)'),
    ).toBeInTheDocument();
  });

  it('instituição: respeita analises_year_start/end iniciais e permite quadrienal na aba Artigos', async () => {
    const { calls, handlers } = analyticsSpy();
    const { user } = await renderRoute(
      `/instituicoes/${INSTITUTION_ID}?analises=true&analises_year_start=2017&analises_year_end=2020`,
      { handlers },
    );

    await waitFor(() => {
      expect(calls.terms.at(-1)?.get('year_start')).toBe('2017');
      expect(calls.terms.at(-1)?.get('year_end')).toBe('2020');
      expect(calls.qualisCounts.at(-1)?.get('year_start')).toBe('2017');
      expect(calls.qualisCounts.at(-1)?.get('year_end')).toBe('2020');
    });
    expect(
      screen.getByText('2017–2020 (Quadrienal CAPES)'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Artigos' }));
    await waitFor(() => expect(calls.articleMetrics.length).toBeGreaterThan(0));

    const tabQuadButtons = screen.getAllByRole('button', { name: '2021–2024' });
    await user.click(tabQuadButtons.at(-1)!);

    await waitFor(() => {
      expect(calls.articleMetrics.at(-1)?.get('year_start')).toBe('2021');
      expect(calls.articleMetrics.at(-1)?.get('year_end')).toBe('2024');
    });
  });
});
