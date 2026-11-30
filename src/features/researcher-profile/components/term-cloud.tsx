import { useMemo } from 'react';
import { Cloud } from 'lucide-react';
import type { ResearcherTerm } from '@/entities/researcher/model';
import { Card } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { TermCloudSvg } from '@/shared/ui/term-cloud';
import {
  computeTermCloudLayout,
  DEFAULT_MAX_TERMS,
} from '@/shared/ui/term-cloud-layout';

export interface TermCloudProps {
  terms: readonly ResearcherTerm[];
  isLoading?: boolean;
  isError?: boolean;
  maxTerms?: number;
}

/**
 * Nuvem de termos mais frequentes nos títulos das produções (`/v2/researcher/{id}/terms`).
 */
export function TermCloud({
  terms,
  isLoading,
  isError,
  maxTerms = DEFAULT_MAX_TERMS,
}: TermCloudProps) {
  const placedTerms = useMemo(
    () => computeTermCloudLayout(terms, { maxTerms }),
    [terms, maxTerms],
  );

  if (isError) {
    return null;
  }

  if (isLoading) {
    return (
      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Cloud className="size-5 text-muted-foreground" aria-hidden />
          Nuvem de termos
        </h2>
        <Card className="p-4">
          <Skeleton className="h-[220px] w-full rounded-md" />
        </Card>
      </section>
    );
  }

  if (placedTerms.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
        <Cloud className="size-5 text-muted-foreground" aria-hidden />
        Nuvem de termos
      </h2>
      <Card className="p-3">
        <TermCloudSvg
          terms={terms}
          maxTerms={maxTerms}
          ariaLabel="Nuvem de termos mais frequentes nas produções"
        />
      </Card>
    </section>
  );
}
