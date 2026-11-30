import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Card } from './card';
import { SectionError } from './section-error';
import { Skeleton } from './skeleton';

export type AnalyticsSlotStatus = 'loading' | 'ready' | 'empty' | 'error';

export interface AnalyticsSlot {
  key: string;
  title: string;
  description?: string;
  /** Largura no `lg`, em colunas de 12, quando o vizinho da linha existe. */
  span: 4 | 5 | 6 | 7 | 8 | 12;
  status: AnalyticsSlotStatus;
  error?: unknown;
  onRetry?: () => void;
  content?: ReactNode;
}

// Classes completas (o Tailwind não enxerga classes montadas por string).
const SPAN_CLASS: Record<AnalyticsSlot['span'], string> = {
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  12: 'lg:col-span-12',
};

export interface AnalyticsGridProps {
  /** Linhas da grade; cada linha soma 12 colunas no `lg`. */
  rows: readonly (readonly AnalyticsSlot[])[];
  /** Mostrado quando todos os gráficos voltam vazios. */
  emptyState?: ReactNode;
  className?: string;
}

/**
 * Grade de gráficos sem buracos: um gráfico sem dados sai da grade e o
 * vizinho da mesma linha ocupa a largura toda. Abaixo do `lg`, uma coluna.
 */
export function AnalyticsGrid({
  rows,
  emptyState,
  className,
}: AnalyticsGridProps) {
  const visibleRows = rows
    .map((row) => row.filter((slot) => slot.status !== 'empty'))
    .filter((row) => row.length > 0);

  if (visibleRows.length === 0) {
    return emptyState ?? null;
  }

  return (
    <div className={cn('grid grid-cols-1 gap-4 lg:grid-cols-12', className)}>
      {visibleRows.flatMap((row) =>
        row.map((slot) => (
          <AnalyticsCard
            key={slot.key}
            slot={slot}
            className={
              row.length === 1 ? SPAN_CLASS[12] : SPAN_CLASS[slot.span]
            }
          />
        )),
      )}
    </div>
  );
}

function AnalyticsCard({
  slot,
  className,
}: {
  slot: AnalyticsSlot;
  className?: string;
}) {
  return (
    <Card
      data-slot-key={slot.key}
      className={cn('min-w-0 gap-4 p-5', className)}
    >
      <header className="flex flex-col gap-0.5">
        <h3 className="text-base font-semibold tracking-tight">{slot.title}</h3>
        {slot.description && (
          <p className="text-xs text-muted-foreground">{slot.description}</p>
        )}
      </header>
      {slot.status === 'loading' && (
        <Skeleton className="h-48 w-full" aria-label="Carregando" />
      )}
      {slot.status === 'error' && (
        <SectionError error={slot.error} onRetry={slot.onRetry} />
      )}
      {slot.status === 'ready' && slot.content}
    </Card>
  );
}
