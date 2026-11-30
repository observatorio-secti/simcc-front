import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/errors';

const fetchMock =
  vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>();

vi.stubGlobal('fetch', fetchMock);
vi.stubEnv('VITE_SIMCC_API_URL', 'http://api.test/simcc/api/');

const {
  analyticsKeys,
  analyticsMetricsQueryOptions,
  analyticsPagesQueryOptions,
} = await import('./queries');

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

function createQueryFnContext<TQueryKey>(queryKey: TQueryKey) {
  const controller = new AbortController();
  return {
    controller,
    context: {
      queryKey,
      signal: controller.signal,
      meta: undefined,
      client: {} as never,
    },
  };
}

afterEach(() => {
  fetchMock.mockReset();
});

describe('analytics queries', () => {
  it('busca métricas consolidadas em GET /v2/analytics', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        data: [],
        summary: {
          total_events: 0,
          total_active_users: 0,
          start_date: '30daysAgo',
          end_date: 'today',
        },
        meta: { took_ms: 1, cached: false, timestamp: '2026-11-20T00:00:00Z' },
      }),
    );

    const opts = analyticsMetricsQueryOptions();
    const { context } = createQueryFnContext(opts.queryKey);
    expect(opts.queryKey).toEqual(analyticsKeys.metrics({}));
    const result = await opts.queryFn!(context);

    expect(result.summary.total_events).toBe(0);
    const req = fetchMock.mock.calls[0]![0] as Request;
    expect(req.url).toBe('http://api.test/simcc/api/v2/analytics');
  });

  it('envia system, limit e offset para GET /v2/analytics/pages', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        data: [{ page_path: '/ictite/indicadores', page_views: 88 }],
        total: 1,
      }),
    );

    const opts = analyticsPagesQueryOptions({
      system: 'ictite',
      limit: 15,
      offset: 30,
    });
    const { context } = createQueryFnContext(opts.queryKey);
    const result = await opts.queryFn!(context);

    expect(result.data[0]?.page_path).toBe('/ictite/indicadores');
    const req = fetchMock.mock.calls[0]![0] as Request;
    const url = new URL(req.url);
    expect(url.pathname).toBe('/simcc/api/v2/analytics/pages');
    expect(url.searchParams.get('system')).toBe('ictite');
    expect(url.searchParams.get('limit')).toBe('15');
    expect(url.searchParams.get('offset')).toBe('30');
  });

  it('propaga ApiError quando o endpoint de analytics falha', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { error: { code: 'ga4_error', message: 'GA4 indisponível' } },
        502,
      ),
    );

    const opts = analyticsMetricsQueryOptions();
    const { context } = createQueryFnContext(opts.queryKey);
    await expect(opts.queryFn!(context)).rejects.toBeInstanceOf(ApiError);
  });
});
