import { useQuery } from '@tanstack/react-query';
import { useLocation, useMatches } from '@tanstack/react-router';
import { Clock, Construction, Database } from 'lucide-react';
import {
  cadenceLabel,
  computeOverallSeverity,
  evaluateSourceSeverity,
  formatDateTime,
  formatRelativeAge,
  formatShortDayMonth,
  FRESHNESS_SOURCE_DEFAULTS,
  freshnessQueryOptions,
  resolveRouteFreshness,
  useFreshnessSnapshot,
  type FreshnessSeverity,
  type SourceFreshness,
} from '@/entities/freshness';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { focusRing } from '@/shared/ui/focus-ring';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { Separator } from '@/shared/ui/separator';

const SEVERITY_DOT_CLASSES: Record<FreshnessSeverity, string> = {
  ok: 'bg-emerald-500',
  warning: 'bg-amber-500',
  stale: 'bg-destructive',
  unknown: 'bg-muted-foreground/50',
};

function StatusDot({
  severity,
  animated = false,
}: {
  severity: FreshnessSeverity;
  animated?: boolean;
}) {
  if (animated && severity === 'stale') {
    return (
      <span
        aria-hidden="true"
        className="relative flex size-2.5 shrink-0 items-center justify-center"
      >
        <span
          data-freshness-ping=""
          className="absolute inline-flex size-full animate-ping rounded-full bg-destructive/75 motion-reduce:animate-none"
        />
        <span className="relative inline-flex size-2 rounded-full bg-destructive" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      data-freshness-dot={severity}
      className={cn(
        'inline-block size-2 shrink-0 rounded-full',
        SEVERITY_DOT_CLASSES[severity],
        animated &&
          severity === 'warning' &&
          'animate-pulse motion-reduce:animate-none',
      )}
    />
  );
}

function formatTimestampWithAge(iso: string | null | undefined): string {
  const formatted = formatDateTime(iso);
  if (!formatted) return 'Sem registro';
  const age = formatRelativeAge(iso);
  return age ? `${formatted} (${age})` : formatted;
}

function SourceRow({ source }: { source: SourceFreshness }) {
  const severity = evaluateSourceSeverity(source);

  return (
    <li className="rounded-lg border bg-background/60 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <StatusDot severity={severity} />
          <span className="truncate text-xs font-semibold text-foreground">
            {source.label}
          </span>
        </div>
        <Badge variant="outline" size="sm">
          {cadenceLabel(source.cadence)}
        </Badge>
      </div>

      <dl className="mt-2 space-y-1 text-[11px] text-muted-foreground">
        <div className="flex items-baseline justify-between gap-2">
          <dt className="shrink-0">Coletado na fonte:</dt>
          <dd className="text-right font-medium text-foreground tabular-nums">
            {formatTimestampWithAge(source.collected_at)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <dt className="shrink-0">Atualizado no banco:</dt>
          <dd className="text-right font-medium text-foreground tabular-nums">
            {formatTimestampWithAge(source.updated_at)}
          </dd>
        </div>
      </dl>
    </li>
  );
}

function pillLabel(
  severity: FreshnessSeverity,
  dataAsOf: string | null,
): string {
  switch (severity) {
    case 'ok': {
      const shortDate = formatShortDayMonth(dataAsOf);
      return shortDate ? `Base de ${shortDate}` : 'Base atualizada';
    }
    case 'warning':
      return 'Atualização atrasada';
    case 'stale':
      return 'Dados desatualizados';
    case 'unknown':
      return 'Atualização indisponível';
  }
}

function pillBorderClass(severity: FreshnessSeverity): string {
  switch (severity) {
    case 'warning':
      return 'border-amber-500/40';
    case 'stale':
      return 'border-destructive/50';
    default:
      return 'border-border';
  }
}

/**
 * Pill flutuante no canto inferior direito que informa o frescor das fontes
 * externas usadas pela rota pública atual.
 */
export function DataFreshnessWidget() {
  const matches = useMatches();
  const location = useLocation();
  const config = resolveRouteFreshness(matches, location);
  const snapshot = useFreshnessSnapshot();

  const { data: fallbackResponse } = useQuery({
    ...freshnessQueryOptions(),
    enabled: config?.mode === 'sources' && snapshot.sources === null,
  });

  if (
    !config ||
    (config.mode !== 'under-construction' && config.mode !== 'sources')
  ) {
    return null;
  }

  const isMaria = /\/maria(?:\/|$)/.test(location.pathname);
  const positionClass = isMaria
    ? 'right-3 bottom-3 md:right-4 md:bottom-4'
    : 'right-4 bottom-4';

  if (config.mode === 'under-construction') {
    return (
      <div className={cn('fixed z-30', positionClass)}>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              data-freshness-state="under-construction"
              className={cn(
                'inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-card/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-md backdrop-blur-sm transition-colors hover:bg-accent',
                focusRing,
              )}
            >
              <Construction
                aria-hidden="true"
                className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
              />
              <span>Fontes em construção</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="end"
            sideOffset={8}
            className="w-80 p-4 sm:w-96"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Construction
                  aria-hidden="true"
                  className="size-4 text-amber-600 dark:text-amber-400"
                />
                <span>Monitoramento de fontes</span>
              </div>
              <Badge
                variant="outline"
                size="sm"
                className="border-amber-500/40 text-amber-700 dark:text-amber-300"
              >
                Em construção
              </Badge>
            </div>
            <Separator className="my-3" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {config.message}
            </p>
          </PopoverContent>
        </Popover>
      </div>
    );
  }

  const effectiveDataAsOf =
    snapshot.dataAsOf ?? fallbackResponse?.data.published_at ?? null;
  const effectiveSources =
    snapshot.sources ?? fallbackResponse?.data.sources ?? null;

  const resolvedSources = config.sources.map((id) => {
    const fromApi = effectiveSources?.[id];
    if (fromApi) return { id, source: fromApi };
    const defaults = FRESHNESS_SOURCE_DEFAULTS[id];
    return {
      id,
      source: {
        label: defaults.label,
        cadence: defaults.cadence,
        collected_at: null,
        updated_at: null,
      } satisfies SourceFreshness,
    };
  });

  const overallSeverity = computeOverallSeverity(
    resolvedSources.map((item) => item.source),
    effectiveDataAsOf,
  );
  const formattedPublishedAt = formatDateTime(effectiveDataAsOf);

  return (
    <div className={cn('fixed z-30', positionClass)}>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-freshness-state={overallSeverity}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border bg-card/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-md backdrop-blur-sm transition-colors hover:bg-accent',
              pillBorderClass(overallSeverity),
              focusRing,
            )}
          >
            <StatusDot severity={overallSeverity} animated />
            <span>{pillLabel(overallSeverity, effectiveDataAsOf)}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          sideOffset={8}
          className="w-80 p-4 sm:w-96"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Database
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
              />
              <span>{config.contextLabel ?? 'Fontes desta página'}</span>
            </div>
            {formattedPublishedAt ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock aria-hidden="true" className="size-3.5 shrink-0" />
                <span>Última publicação no banco: {formattedPublishedAt}</span>
              </p>
            ) : null}
          </div>

          <Separator className="my-3" />

          <ul className="space-y-2">
            {resolvedSources.map(({ id, source }) => (
              <SourceRow key={id} source={source} />
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
}
