import type { Schema } from '@/api/types';

export const FRESHNESS_SOURCE_IDS = [
  'lattes',
  'capes',
  'openalex',
  'qualis',
  'foment',
  'oda',
  'labs',
] as const;

export type FreshnessSourceId = (typeof FRESHNESS_SOURCE_IDS)[number];

export type FreshnessCadence = 'daily' | 'monthly' | 'semiannual' | 'manual';

export type FreshnessSeverity = 'ok' | 'warning' | 'stale' | 'unknown';

export type SourceFreshness = Schema<'SourceFreshness'>;

export type FreshnessData = Schema<'FreshnessData'>;

export type RouteFreshnessConfig =
  | {
      mode: 'sources';
      sources: readonly FreshnessSourceId[];
      contextLabel?: string;
    }
  | { mode: 'under-construction'; message: string }
  | { mode: 'hidden' };

export const FRESHNESS_SOURCE_DEFAULTS: Record<
  FreshnessSourceId,
  { label: string; cadence: FreshnessCadence }
> = {
  lattes: { label: 'Plataforma Lattes (CNPq)', cadence: 'daily' },
  capes: { label: 'Plataforma Sucupira (CAPES)', cadence: 'semiannual' },
  openalex: { label: 'OpenAlex', cadence: 'monthly' },
  qualis: { label: 'Qualis Periódicos (CAPES)', cadence: 'semiannual' },
  foment: { label: 'Bolsistas CNPq', cadence: 'semiannual' },
  oda: { label: 'Grupos de Pesquisa (ODA)', cadence: 'monthly' },
  labs: { label: 'Laboratórios de Pesquisa', cadence: 'monthly' },
};

const SEVERITY_RANK: Record<FreshnessSeverity, number> = {
  unknown: 0,
  ok: 1,
  warning: 2,
  stale: 3,
};

const CADENCE_THRESHOLDS_HOURS: Record<
  Exclude<FreshnessCadence, 'manual'>,
  { ok: number; warning: number }
> = {
  daily: { ok: 48, warning: 7 * 24 },
  monthly: { ok: 35 * 24, warning: 60 * 24 },
  semiannual: { ok: 190 * 24, warning: 220 * 24 },
};

const CADENCE_LABELS: Record<FreshnessCadence, string> = {
  daily: 'Diária',
  monthly: 'Mensal',
  semiannual: 'Semestral',
  manual: 'Manual',
};

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const trimmed = iso.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  return Number.isNaN(ms) ? null : ms;
}

function worstSeverity(
  severities: readonly FreshnessSeverity[],
): FreshnessSeverity {
  let worst: FreshnessSeverity = 'unknown';
  for (const severity of severities) {
    if (SEVERITY_RANK[severity] > SEVERITY_RANK[worst]) {
      worst = severity;
    }
  }
  return worst;
}

/** Avalia a severidade de um timestamp ISO conforme a cadência esperada. */
export function evaluateTimestampSeverity(
  cadence: FreshnessCadence,
  iso: string | null | undefined,
  now?: Date,
): FreshnessSeverity {
  const tsMs = parseIsoMs(iso);
  if (tsMs === null) return 'unknown';
  if (cadence === 'manual') return 'ok';

  const nowMs = (now ?? new Date()).getTime();
  const ageHours = Math.max(0, (nowMs - tsMs) / 3_600_000);
  const { ok, warning } = CADENCE_THRESHOLDS_HOURS[cadence];

  if (ageHours <= ok) return 'ok';
  if (ageHours <= warning) return 'warning';
  return 'stale';
}

/**
 * Avalia a severidade de uma fonte considerando `collected_at` e `updated_at`
 * disponíveis, retornando a pior severidade encontrada.
 */
export function evaluateSourceSeverity(
  source: SourceFreshness,
  now?: Date,
): FreshnessSeverity {
  const candidates: FreshnessSeverity[] = [];
  if (source.collected_at) {
    candidates.push(
      evaluateTimestampSeverity(source.cadence, source.collected_at, now),
    );
  }
  if (source.updated_at) {
    candidates.push(
      evaluateTimestampSeverity(source.cadence, source.updated_at, now),
    );
  }
  if (candidates.length === 0) return 'unknown';
  return worstSeverity(candidates);
}

/**
 * Combina a pior severidade (`stale > warning > ok > unknown`) entre todas as
 * fontes ativas da rota e o timestamp global `dataAsOf` (avaliado como diário).
 */
export function computeOverallSeverity(
  sources: readonly SourceFreshness[],
  dataAsOf: string | null | undefined,
  now?: Date,
): FreshnessSeverity {
  const severities: FreshnessSeverity[] = sources.map((source) =>
    evaluateSourceSeverity(source, now),
  );
  severities.push(evaluateTimestampSeverity('daily', dataAsOf, now));
  return worstSeverity(severities);
}

function resolveTimeZone(iso: string, timeZone?: string): string | undefined {
  if (timeZone) return timeZone;
  return DATE_ONLY_RE.test(iso.trim()) ? 'UTC' : undefined;
}

function formatWithIntl(
  iso: string | null | undefined,
  options: Intl.DateTimeFormatOptions,
  timeZone?: string,
): string | null {
  const tsMs = parseIsoMs(iso);
  if (tsMs === null || !iso) return null;
  const resolvedTz = resolveTimeZone(iso, timeZone);
  return new Intl.DateTimeFormat('pt-BR', {
    ...options,
    ...(resolvedTz ? { timeZone: resolvedTz } : {}),
  }).format(tsMs);
}

/** Formata data curta em pt-BR (`18/12`). */
export function formatShortDayMonth(
  iso: string | null | undefined,
  timeZone?: string,
): string | null {
  return formatWithIntl(iso, { day: '2-digit', month: '2-digit' }, timeZone);
}

/** Formata data completa em pt-BR (`18/12/2026`). */
export function formatFullDate(
  iso: string | null | undefined,
  timeZone?: string,
): string | null {
  return formatWithIntl(
    iso,
    { day: '2-digit', month: '2-digit', year: 'numeric' },
    timeZone,
  );
}

/** Formata data e hora em pt-BR (`18/12/2026 às 02:45`). */
export function formatDateTime(
  iso: string | null | undefined,
  timeZone?: string,
): string | null {
  const datePart = formatFullDate(iso, timeZone);
  const timePart = formatWithIntl(
    iso,
    { hour: '2-digit', minute: '2-digit', hour12: false },
    timeZone,
  );
  if (!datePart || !timePart) return null;
  return `${datePart} às ${timePart}`;
}

/** Formata idade relativa em pt-BR (`hoje`, `ontem`, `há 3 dias`, etc.). */
export function formatRelativeAge(
  iso: string | null | undefined,
  now?: Date,
): string | null {
  const tsMs = parseIsoMs(iso);
  if (tsMs === null) return null;

  const nowMs = (now ?? new Date()).getTime();
  const diffDays = Math.floor(Math.max(0, nowMs - tsMs) / 86_400_000);

  if (diffDays === 0) return 'hoje';
  if (diffDays === 1) return 'ontem';
  if (diffDays < 30) return `há ${diffDays} dias`;
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return months === 1 ? 'há 1 mês' : `há ${months} meses`;
  }
  const years = Math.floor(diffDays / 365);
  return years === 1 ? 'há 1 ano' : `há ${years} anos`;
}

/** Rótulo em português para a cadência de atualização da fonte. */
export function cadenceLabel(cadence: FreshnessCadence): string {
  return CADENCE_LABELS[cadence];
}
