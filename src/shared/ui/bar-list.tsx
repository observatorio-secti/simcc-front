import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

const countFormatter = new Intl.NumberFormat('pt-BR');

export interface BarListItem {
  key: string;
  label: string;
  value: number;
  /** Classe de fundo da barra (do tema, ex.: `bg-area-saude`). */
  barClassName?: string;
  /** Marcador antes do rótulo (ex.: bolinha de Qualis). */
  marker?: ReactNode;
}

export interface BarListProps {
  items: readonly BarListItem[];
  /** Quantos itens mostrar, na ordem recebida. */
  limit?: number;
  ariaLabel: string;
  className?: string;
}

/**
 * Barras horizontais com rótulo e valor. A barra é proporcional ao maior
 * valor da lista exibida.
 */
export function BarList({ items, limit, ariaLabel, className }: BarListProps) {
  const visible = limit === undefined ? items : items.slice(0, limit);
  const max = Math.max(1, ...visible.map((item) => item.value));

  return (
    <ul
      aria-label={ariaLabel}
      className={cn('flex flex-col gap-2.5', className)}
    >
      {visible.map((item) => (
        <li
          key={item.key}
          className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]"
        >
          <span
            className="flex min-w-0 items-center gap-1.5 font-medium"
            title={item.label}
          >
            {item.marker}
            <span className="truncate">{item.label}</span>
          </span>
          <span
            aria-hidden
            className="h-2 overflow-hidden rounded-full bg-secondary"
          >
            <span
              data-testid="bar-fill"
              className={cn(
                'block h-full rounded-full',
                item.barClassName ?? 'bg-eng-blue',
              )}
              style={{ width: `${(item.value / max) * 100}%` }}
            />
          </span>
          <span className="text-right text-muted-foreground tabular-nums">
            {countFormatter.format(item.value)}
          </span>
        </li>
      ))}
    </ul>
  );
}
