import { useId } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ChartColumnBig } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { focusRing } from '@/shared/ui/focus-ring';

export interface ProgramMetricsCardProps {
  programId: string;
  className?: string;
}

/**
 * Cartão-botão azul horizontal de ponta a ponta na página do programa que
 * destaca e leva o usuário à página dedicada de métricas.
 */
export function ProgramMetricsCard({
  programId,
  className,
}: ProgramMetricsCardProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={cn('w-full', className)}>
      <Link
        to="/pos-graduacao/$id/metricas"
        params={{ id: programId }}
        aria-labelledby={titleId}
        className={cn(
          'group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-lg bg-eng-blue p-6 text-white shadow-md shadow-eng-blue/20 transition-colors hover:bg-eng-dark-blue',
          focusRing,
        )}
      >
        <div className="relative z-10 flex min-w-0 items-start gap-3.5 sm:items-center">
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center rounded-lg bg-white/15 text-white"
          >
            <ChartColumnBig className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-tight text-white"
            >
              Métricas do programa
            </h2>
            <p className="text-sm text-white/85">
              Temas, periódicos, áreas, bolsas e artigos por estrato Qualis
            </p>
          </div>
        </div>

        <span
          aria-hidden
          className="relative z-10 grid size-12 shrink-0 place-items-center"
        >
          <span className="absolute inset-0 animate-peek-halo rounded-full bg-white/35 motion-reduce:animate-none" />
          <span className="relative grid size-12 place-items-center rounded-full bg-white/20 text-white transition-colors group-hover:bg-white/25">
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </span>
      </Link>
    </section>
  );
}
