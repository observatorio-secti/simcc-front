import type { FreshnessSourceId, RouteFreshnessConfig } from './model';

export interface RouteFreshnessMatch {
  routeId: string;
  pathname?: string;
  staticData?: {
    freshness?: RouteFreshnessConfig;
  };
}

export interface RouteFreshnessLocation {
  pathname: string;
  searchStr?: string;
}

const LATTES_ONLY_TABS = new Set([
  'books',
  'book_chapters',
  'patents',
  'software',
  'events',
  'research_projects',
  'brands',
  'guidances',
  'reports',
  'magazine_texts',
  'event_works',
]);

const ARTICLE_PATH_RE = /\/producoes\/(?:artigo|article)(?:\/|$)/;

function resolveBuscaFreshness(
  searchStr: string | undefined,
): ResolvedRouteFreshness {
  const params = new URLSearchParams(searchStr ?? '');
  const production = params.get('production')?.trim() ?? '';
  if (production) {
    if (production.startsWith('article:')) {
      return {
        mode: 'sources',
        sources: ['lattes', 'openalex', 'qualis'],
        contextLabel: 'Artigo',
      };
    }
    return {
      mode: 'sources',
      sources: ['lattes'],
      contextLabel: 'Produção científica',
    };
  }

  const researcher = params.get('researcher')?.trim() ?? '';
  if (researcher) {
    return {
      mode: 'sources',
      sources: ['lattes', 'capes', 'openalex', 'qualis', 'foment'],
      contextLabel: 'Perfil do pesquisador',
    };
  }

  const tab = params.get('tab')?.trim() ?? '';
  if (tab === 'scholarships') {
    return {
      mode: 'sources',
      sources: ['foment', 'lattes'],
      contextLabel: 'Bolsistas',
    };
  }
  if (tab === 'magazines') {
    return {
      mode: 'sources',
      sources: ['qualis', 'lattes'],
      contextLabel: 'Periódicos',
    };
  }
  if (tab === 'articles') {
    return {
      mode: 'sources',
      sources: ['lattes', 'openalex', 'qualis'],
      contextLabel: 'Artigos',
    };
  }
  if (LATTES_ONLY_TABS.has(tab)) {
    return {
      mode: 'sources',
      sources: ['lattes'],
      contextLabel: 'Produções científicas',
    };
  }

  const defaultSources: readonly FreshnessSourceId[] = [
    'lattes',
    'capes',
    'openalex',
    'foment',
  ];
  return {
    mode: 'sources',
    sources: defaultSources,
    contextLabel: 'Pesquisadores',
  };
}

export type ResolvedRouteFreshness = Exclude<
  RouteFreshnessConfig,
  { mode: 'hidden' }
>;

/**
 * Resolve a configuração efetiva de frescor da rota ativa considerando
 * `staticData.freshness` do match mais profundo e refinos de `/busca` e
 * `/producoes/$kind/$id`.
 */
export function resolveRouteFreshness(
  matches: readonly RouteFreshnessMatch[],
  location: RouteFreshnessLocation,
): ResolvedRouteFreshness | null {
  let deepestMatch: RouteFreshnessMatch | undefined;
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const match = matches[i];
    if (match?.staticData?.freshness !== undefined) {
      deepestMatch = match;
      break;
    }
  }

  const config = deepestMatch?.staticData?.freshness;
  if (!config || config.mode === 'hidden') return null;
  if (config.mode === 'under-construction') return config;

  const normalizedPath = location.pathname.replace(/\/+$/, '');
  if (
    deepestMatch?.routeId === '/_public/busca' ||
    /(?:^|\/)busca$/.test(normalizedPath)
  ) {
    return resolveBuscaFreshness(location.searchStr);
  }

  if (deepestMatch?.routeId === '/_public/producoes/$kind/$id') {
    if (ARTICLE_PATH_RE.test(location.pathname)) {
      return {
        mode: 'sources',
        sources: ['lattes', 'openalex', 'qualis'],
        contextLabel: 'Artigo',
      };
    }
    return {
      mode: 'sources',
      sources: ['lattes'],
      contextLabel: 'Produção científica',
    };
  }

  return config;
}
