import { z } from 'zod';
import type { QueryOf, ResponseOf, Schemas } from '@/api/types';

export type AnalyticsResponse = ResponseOf<'/analytics'>;
export type AnalyticsMetricItem = Schemas['AnalyticsMetricItem'];
export type AnalyticsSummary = Schemas['AnalyticsSummary'];
export type AnalyticsPagesResponse = ResponseOf<'/analytics/pages'>;
export type AnalyticsPageMetric = Schemas['AnalyticsPageMetric'];

export type AnalyticsQuery = QueryOf<'/analytics'>;
export type AnalyticsPagesQuery = QueryOf<'/analytics/pages'>;
export type AnalyticsSystem = NonNullable<AnalyticsPagesQuery['system']>;

export const ANALYTICS_PAGES_PAGE_SIZE = 15;

export const ANALYTICS_SYSTEM_OPTIONS = [
  { value: 'simcc', label: 'SimCC' },
  { value: 'ictite', label: 'ICTite' },
  { value: 'licuri', label: 'Licuri' },
] as const satisfies ReadonlyArray<{ value: AnalyticsSystem; label: string }>;

export function analyticsSystemLabel(system: AnalyticsSystem): string {
  return (
    ANALYTICS_SYSTEM_OPTIONS.find((option) => option.value === system)?.label ??
    system
  );
}

/** Search params da visão geral do console (`/console`). */
export const consoleOverviewSearchSchema = z.object({
  system: z.enum(['simcc', 'ictite', 'licuri']).optional().catch(undefined),
  page: z.preprocess((raw) => {
    const num =
      typeof raw === 'number'
        ? raw
        : typeof raw === 'string' && raw.trim() !== ''
          ? Number(raw)
          : NaN;
    return Number.isInteger(num) && num >= 1 ? num : undefined;
  }, z.number().int().min(1).optional()),
});

export type ConsoleOverviewSearch = z.infer<typeof consoleOverviewSearchSchema>;

export function resolveConsoleOverviewSearch(search: ConsoleOverviewSearch): {
  system: AnalyticsSystem;
  page: number;
} {
  return {
    system: search.system ?? 'simcc',
    page: search.page ?? 1,
  };
}

export function analyticsPagesParams(
  search: ConsoleOverviewSearch,
): AnalyticsPagesQuery {
  const { system, page } = resolveConsoleOverviewSearch(search);
  return {
    system,
    limit: ANALYTICS_PAGES_PAGE_SIZE,
    offset: (page - 1) * ANALYTICS_PAGES_PAGE_SIZE,
  };
}

export interface DailyTrafficPoint {
  dateRaw: string;
  dateLabel: string;
  pageViews: number;
  sessions: number;
  activeUsers: number;
}

export interface CountryAccessMetric {
  country: string;
  pageViews: number;
  percentage: number;
}

export interface EventAccessMetric {
  eventName: string;
  eventLabel: string;
  count: number;
  percentage: number;
}

export interface AnalyticsDashboardData {
  totalPageViews: number;
  totalSessions: number;
  totalNewUsers: number;
  totalActiveUsers: number;
  totalEvents: number;
  avgDailyPageViews: number;
  dailyTrends: DailyTrafficPoint[];
  topCountries: CountryAccessMetric[];
  eventBreakdown: EventAccessMetric[];
  startDate: string;
  endDate: string;
}

const EVENT_LABELS: Record<string, string> = {
  page_view: 'Visualizações de página',
  session_start: 'Sessões iniciadas',
  first_visit: 'Novos visitantes',
  scroll: 'Rolagens de conteúdo',
  user_engagement: 'Engajamento de sessão',
  click: 'Cliques e interações',
};

const COUNTRY_TRANSLATIONS: Record<string, string> = {
  Brazil: 'Brasil',
  'Hong Kong': 'Hong Kong',
  'United States': 'Estados Unidos',
  China: 'China',
  Singapore: 'Singapura',
  Poland: 'Polônia',
  Germany: 'Alemanha',
  France: 'França',
  Portugal: 'Portugal',
  Spain: 'Espanha',
  Canada: 'Canadá',
  Japan: 'Japão',
};

function formatShortDay(dateRaw: string): string {
  if (dateRaw.includes('-')) {
    const [, month, day] = dateRaw.split('-');
    if (day && month) return `${day}/${month}`;
  }
  if (/^\d{8}$/.test(dateRaw)) {
    return `${dateRaw.slice(6, 8)}/${dateRaw.slice(4, 6)}`;
  }
  return dateRaw;
}

function formatFullDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

export function formatAnalyticsPeriod(
  startDate: string,
  endDate: string,
): string {
  if (startDate === '30daysAgo' && endDate === 'today') {
    return 'Últimos 30 dias';
  }
  const start = formatFullDate(startDate);
  const end = formatFullDate(endDate);
  if (start && end) return `${start} – ${end}`;
  return 'Últimos 30 dias';
}

/** Agrega os itens brutos de `GET /v2/analytics` em KPIs, série diária e rankings. */
export function aggregateAnalytics(
  response: AnalyticsResponse,
): AnalyticsDashboardData {
  let totalPageViews = 0;
  let totalSessions = 0;
  let totalNewUsers = 0;
  let totalEventsCalculated = 0;

  const countryCounts: Record<string, number> = {};
  const eventCounts: Record<string, number> = {};
  const dailyMap: Record<
    string,
    {
      dateRaw: string;
      pageViews: number;
      sessions: number;
      activeUsers: number;
    }
  > = {};

  for (const item of response.data) {
    const dateRaw = item.date || '';
    const eventName = item.event_name || '';
    const country = item.country || 'Outro';
    const eventCount = Number(item.event_count || 0);
    const activeUsers = Number(item.active_users || 0);

    totalEventsCalculated += eventCount;
    if (eventName) {
      eventCounts[eventName] = (eventCounts[eventName] || 0) + eventCount;
    }

    if (eventName === 'page_view') {
      totalPageViews += eventCount;
      const translatedCountry = COUNTRY_TRANSLATIONS[country] ?? country;
      countryCounts[translatedCountry] =
        (countryCounts[translatedCountry] || 0) + eventCount;
    } else if (eventName === 'session_start') {
      totalSessions += eventCount;
    } else if (eventName === 'first_visit') {
      totalNewUsers += eventCount;
    }

    if (dateRaw) {
      let dayEntry = dailyMap[dateRaw];
      if (!dayEntry) {
        dayEntry = {
          dateRaw,
          pageViews: 0,
          sessions: 0,
          activeUsers: 0,
        };
        dailyMap[dateRaw] = dayEntry;
      }

      if (eventName === 'page_view') {
        dayEntry.pageViews += eventCount;
      } else if (eventName === 'session_start') {
        dayEntry.sessions += eventCount;
      }
      dayEntry.activeUsers = Math.max(dayEntry.activeUsers, activeUsers);
    }
  }

  const dailyTrends: DailyTrafficPoint[] = Object.keys(dailyMap)
    .sort()
    .map((key) => {
      const entry = dailyMap[key]!;
      return {
        dateRaw: entry.dateRaw,
        dateLabel: formatShortDay(entry.dateRaw),
        pageViews: entry.pageViews,
        sessions: entry.sessions,
        activeUsers: entry.activeUsers,
      };
    });

  const topCountries: CountryAccessMetric[] = Object.entries(countryCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([country, pageViews]) => ({
      country,
      pageViews,
      percentage: totalPageViews > 0 ? (pageViews / totalPageViews) * 100 : 0,
    }));

  const totalEvents = response.summary?.total_events ?? totalEventsCalculated;

  const eventBreakdown: EventAccessMetric[] = Object.entries(eventCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([eventName, count]) => ({
      eventName,
      eventLabel: EVENT_LABELS[eventName] ?? eventName,
      count,
      percentage: totalEvents > 0 ? (count / totalEvents) * 100 : 0,
    }));

  const avgDailyPageViews =
    dailyTrends.length > 0
      ? Math.round(totalPageViews / dailyTrends.length)
      : 0;

  return {
    totalPageViews,
    totalSessions,
    totalNewUsers,
    totalActiveUsers: response.summary?.total_active_users ?? 0,
    totalEvents,
    avgDailyPageViews,
    dailyTrends,
    topCountries,
    eventBreakdown,
    startDate: response.summary?.start_date ?? '30daysAgo',
    endDate: response.summary?.end_date ?? 'today',
  };
}
