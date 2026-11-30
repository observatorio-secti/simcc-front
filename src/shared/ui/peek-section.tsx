import { useId, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';

export interface PeekSectionProps {
  title: string;
  /** Texto curto sob o título. */
  description?: string;
  icon?: LucideIcon;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Rótulo do convite para abrir (ex.: "Ver análises (5 gráficos)"). */
  expandLabel: string;
  /** Prévia decorativa exibida borrada enquanto a seção está recolhida. */
  preview?: ReactNode;
  /**
   * Conteúdo da seção. Só é montado quando `open` é verdadeiro: quem busca
   * dados aqui dentro só dispara as requisições depois do clique.
   */
  children: ReactNode;
  className?: string;
}

/**
 * Seção recolhida com prévia borrada e um botão central animado que convida
 * a expandir. Aberta, mostra o conteúdo e um botão para recolher.
 */
export function PeekSection({
  title,
  description,
  icon: Icon,
  open,
  onOpenChange,
  expandLabel,
  preview = <ChartsSilhouette />,
  children,
  className,
}: PeekSectionProps) {
  const titleId = useId();
  const contentId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn('flex flex-col gap-4', className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2
            id={titleId}
            className="flex items-center gap-2 text-lg font-semibold tracking-tight"
          >
            {Icon && <Icon className="size-5 text-eng-blue" aria-hidden />}
            {title}
          </h2>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {open && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded
            aria-controls={contentId}
            onClick={() => onOpenChange(false)}
          >
            Recolher
            <ChevronUp aria-hidden />
          </Button>
        )}
      </div>

      {open ? (
        <div
          id={contentId}
          className="animate-in duration-300 fade-in slide-in-from-top-2"
        >
          {children}
        </div>
      ) : (
        <div className="relative h-56 overflow-hidden rounded-lg border bg-card">
          <div
            aria-hidden
            className="pointer-events-none p-4 opacity-90 blur-[2px] select-none"
          >
            {preview}
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-card/0 via-card/35 to-card/95"
          />
          <button
            type="button"
            aria-expanded={false}
            aria-controls={contentId}
            onClick={() => onOpenChange(true)}
            className="group absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span className="relative grid size-12 place-items-center">
              <span
                aria-hidden
                className="absolute inset-0 animate-peek-halo rounded-full bg-eng-blue motion-reduce:animate-none"
              />
              <span className="relative grid size-12 place-items-center rounded-full bg-eng-blue text-white shadow-lg shadow-eng-blue/30 transition-colors group-hover:bg-eng-dark-blue">
                <ChevronDown
                  aria-hidden
                  className="size-6 animate-peek-nudge motion-reduce:animate-none"
                />
              </span>
            </span>
            <span className="rounded-md bg-card/80 px-2 text-sm font-medium text-foreground">
              {expandLabel}
            </span>
          </button>
        </div>
      )}
    </section>
  );
}

const SILHOUETTE_BARS = [72, 54, 88, 40, 64, 30, 80, 48];
const SILHOUETTE_ROWS = [92, 74, 60, 48, 36];

/** Silhueta estática de gráficos: só forma, sem dados. */
export function ChartsSilhouette() {
  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12 flex h-48 flex-wrap content-center items-center justify-center gap-x-3 gap-y-2 rounded-lg border p-4 md:col-span-7">
        {[28, 16, 22, 12, 34, 14, 20, 10, 26, 18, 12, 24].map((w, i) => (
          <span
            key={i}
            className={cn(
              'rounded bg-muted-foreground/35',
              i % 3 === 0 ? 'h-5' : 'h-3',
            )}
            style={{ width: `${w * 3}px` }}
          />
        ))}
      </div>
      <div className="col-span-12 hidden h-48 flex-col justify-center gap-3 rounded-lg border p-4 md:col-span-5 md:flex">
        {SILHOUETTE_ROWS.map((w, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="h-2.5 w-20 rounded bg-muted-foreground/35" />
            <span
              className="h-2.5 rounded-full bg-eng-blue/60"
              style={{ width: `${w}%` }}
            />
          </div>
        ))}
      </div>
      <div className="col-span-12 flex h-40 items-end gap-2 rounded-lg border p-4">
        {SILHOUETTE_BARS.map((h, i) => (
          <span
            key={i}
            className="flex-1 rounded-t bg-eng-blue/45"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    </div>
  );
}
