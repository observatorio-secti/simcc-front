import { describe, expect, it } from 'vitest';
import { resolveRouteFreshness } from './route-freshness';

describe('resolveRouteFreshness', () => {
  it('retorna null quando nenhuma rota declara freshness ou quando mode é hidden', () => {
    expect(
      resolveRouteFreshness(
        [{ routeId: '__root__' }, { routeId: '/_public/videos' }],
        { pathname: '/videos' },
      ),
    ).toBeNull();

    expect(
      resolveRouteFreshness(
        [
          {
            routeId: '/_public/index',
            staticData: {
              freshness: { mode: 'sources', sources: ['lattes'] },
            },
          },
          {
            routeId: '/_public/videos',
            staticData: { freshness: { mode: 'hidden' } },
          },
        ],
        { pathname: '/videos' },
      ),
    ).toBeNull();
  });

  it('retorna configuração under-construction sem alterações', () => {
    const config = {
      mode: 'under-construction' as const,
      message: 'Em construção',
    };
    expect(
      resolveRouteFreshness(
        [
          {
            routeId: '/_public/grupos-pesquisa/',
            staticData: { freshness: config },
          },
        ],
        { pathname: '/grupos-pesquisa' },
      ),
    ).toEqual(config);
  });

  it('refina /busca de acordo com overlays e abas', () => {
    const buscaMatches = [
      {
        routeId: '/_public/busca',
        staticData: {
          freshness: {
            mode: 'sources' as const,
            sources: ['lattes' as const],
            contextLabel: 'Busca',
          },
        },
      },
    ];

    expect(resolveRouteFreshness(buscaMatches, { pathname: '/busca' })).toEqual(
      {
        mode: 'sources',
        sources: ['lattes', 'capes', 'openalex', 'foment'],
        contextLabel: 'Pesquisadores',
      },
    );

    expect(
      resolveRouteFreshness(buscaMatches, {
        pathname: '/busca',
        searchStr: '?tab=scholarships',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['foment', 'lattes'],
      contextLabel: 'Bolsistas',
    });

    expect(
      resolveRouteFreshness(buscaMatches, {
        pathname: '/busca',
        searchStr: '?tab=magazines',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['qualis', 'lattes'],
      contextLabel: 'Periódicos',
    });

    expect(
      resolveRouteFreshness(buscaMatches, {
        pathname: '/busca',
        searchStr: '?tab=articles',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['lattes', 'openalex', 'qualis'],
      contextLabel: 'Artigos',
    });

    expect(
      resolveRouteFreshness(buscaMatches, {
        pathname: '/busca',
        searchStr: '?tab=patents',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['lattes'],
      contextLabel: 'Produções científicas',
    });

    expect(
      resolveRouteFreshness(buscaMatches, {
        pathname: '/busca',
        searchStr: '?tab=articles&researcher=r-1',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['lattes', 'capes', 'openalex', 'qualis', 'foment'],
      contextLabel: 'Perfil do pesquisador',
    });

    expect(
      resolveRouteFreshness(buscaMatches, {
        pathname: '/busca',
        searchStr: '?researcher=r-1&production=article:a-1',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['lattes', 'openalex', 'qualis'],
      contextLabel: 'Artigo',
    });

    expect(
      resolveRouteFreshness(buscaMatches, {
        pathname: '/busca',
        searchStr: '?researcher=r-1&production=book:b-1',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['lattes'],
      contextLabel: 'Produção científica',
    });
  });

  it('refina /producoes/$kind/$id entre artigos e demais produções', () => {
    const prodMatches = [
      {
        routeId: '/_public/producoes/$kind/$id',
        staticData: {
          freshness: {
            mode: 'sources' as const,
            sources: [
              'lattes' as const,
              'openalex' as const,
              'qualis' as const,
            ],
            contextLabel: 'Produção científica',
          },
        },
      },
    ];

    expect(
      resolveRouteFreshness(prodMatches, {
        pathname: '/producoes/artigo/123',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['lattes', 'openalex', 'qualis'],
      contextLabel: 'Artigo',
    });

    expect(
      resolveRouteFreshness(prodMatches, {
        pathname: '/producoes/livro/456',
      }),
    ).toEqual({
      mode: 'sources',
      sources: ['lattes'],
      contextLabel: 'Produção científica',
    });
  });
});
