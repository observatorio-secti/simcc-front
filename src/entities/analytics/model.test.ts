import { describe, expect, it } from 'vitest';
import {
  ANALYTICS_PAGES_PAGE_SIZE,
  aggregateAnalytics,
  analyticsPagesParams,
  consoleOverviewSearchSchema,
  formatAnalyticsPeriod,
} from './model';

const testMeta = {
  took_ms: 1,
  cached: false,
  timestamp: '2026-11-20T00:00:00Z',
};

describe('consoleOverviewSearchSchema', () => {
  it('aceita busca vazia e ignora entradas inválidas sem exigir parâmetros na URL', () => {
    expect(consoleOverviewSearchSchema.parse({})).toEqual({
      system: undefined,
      page: undefined,
    });
    expect(
      consoleOverviewSearchSchema.parse({ system: 'desconhecido', page: '0' }),
    ).toEqual({
      system: undefined,
      page: undefined,
    });
    expect(
      consoleOverviewSearchSchema.parse({ system: 'ictite', page: '3' }),
    ).toEqual({
      system: 'ictite',
      page: 3,
    });
  });
});

describe('analyticsPagesParams', () => {
  it('calcula offset com base na página e aplica padrões quando omitidos', () => {
    expect(analyticsPagesParams({})).toEqual({
      system: 'simcc',
      limit: ANALYTICS_PAGES_PAGE_SIZE,
      offset: 0,
    });
    expect(analyticsPagesParams({ system: 'licuri', page: 3 })).toEqual({
      system: 'licuri',
      limit: ANALYTICS_PAGES_PAGE_SIZE,
      offset: ANALYTICS_PAGES_PAGE_SIZE * 2,
    });
  });
});

describe('formatAnalyticsPeriod', () => {
  it('formata janela relativa padrão e datas ISO', () => {
    expect(formatAnalyticsPeriod('30daysAgo', 'today')).toBe('Últimos 30 dias');
    expect(formatAnalyticsPeriod('2026-11-01', '2026-11-30')).toBe(
      '01/11/2026 – 30/11/2026',
    );
  });
});

describe('aggregateAnalytics', () => {
  it('agrega KPIs, série diária ordenada, países traduzidos e eventos', () => {
    const dashboard = aggregateAnalytics({
      data: [
        {
          date: '2026-11-20',
          event_name: 'page_view',
          country: 'Brazil',
          host_name: 'observatoriocti.secti.ba.gov.br',
          event_count: 100,
          active_users: 40,
        },
        {
          date: '2026-11-19',
          event_name: 'page_view',
          country: 'United States',
          host_name: 'observatoriocti.secti.ba.gov.br',
          event_count: 50,
          active_users: 20,
        },
        {
          date: '2026-11-19',
          event_name: 'session_start',
          country: 'Brazil',
          host_name: 'observatoriocti.secti.ba.gov.br',
          event_count: 30,
          active_users: 25,
        },
        {
          date: '2026-11-20',
          event_name: 'first_visit',
          country: 'Brazil',
          host_name: 'observatoriocti.secti.ba.gov.br',
          event_count: 12,
          active_users: 12,
        },
      ],
      summary: {
        total_events: 192,
        total_active_users: 60,
        start_date: '2026-11-19',
        end_date: '2026-11-20',
      },
      meta: testMeta,
    });

    expect(dashboard.totalPageViews).toBe(150);
    expect(dashboard.totalSessions).toBe(30);
    expect(dashboard.totalNewUsers).toBe(12);
    expect(dashboard.totalActiveUsers).toBe(60);
    expect(dashboard.totalEvents).toBe(192);
    expect(dashboard.avgDailyPageViews).toBe(75);

    expect(dashboard.dailyTrends).toEqual([
      {
        dateRaw: '2026-11-19',
        dateLabel: '19/11',
        pageViews: 50,
        sessions: 30,
        activeUsers: 25,
      },
      {
        dateRaw: '2026-11-20',
        dateLabel: '20/11',
        pageViews: 100,
        sessions: 0,
        activeUsers: 40,
      },
    ]);

    expect(dashboard.topCountries[0]).toMatchObject({
      country: 'Brasil',
      pageViews: 100,
    });
    expect(dashboard.topCountries[1]).toMatchObject({
      country: 'Estados Unidos',
      pageViews: 50,
    });
    expect(dashboard.eventBreakdown[0]).toMatchObject({
      eventName: 'page_view',
      eventLabel: 'Visualizações de página',
      count: 150,
    });
  });

  it('suporta resposta vazia sem gerar NaN', () => {
    const empty = aggregateAnalytics({
      data: [],
      summary: {
        total_events: 0,
        total_active_users: 0,
        start_date: '30daysAgo',
        end_date: 'today',
      },
      meta: testMeta,
    });

    expect(empty.totalPageViews).toBe(0);
    expect(empty.avgDailyPageViews).toBe(0);
    expect(empty.dailyTrends).toEqual([]);
    expect(empty.topCountries).toEqual([]);
    expect(empty.eventBreakdown).toEqual([]);
  });
});
