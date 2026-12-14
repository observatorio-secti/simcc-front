import { ChartColumnBig, Info } from 'lucide-react';
import { ScopeAnalyticsGrid } from '@/entities/production/ui/scope-analytics-grid';
import { PeekSection } from '@/shared/ui/peek-section';

export interface ProgramAnalyticsProps {
  programId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Aviso opcional quando parte dos docentes não tem currículo indexado no SIMCC. */
  coverageNote?: string | null;
  yearStart?: number;
  yearEnd?: number;
  onYearChange?: (next: { yearStart?: number; yearEnd?: number }) => void;
}

/** Seção "Análises" do detalhe do programa, recolhida até o clique. */
export function ProgramAnalytics({
  programId,
  open,
  onOpenChange,
  coverageNote,
  yearStart,
  yearEnd,
  onYearChange,
}: ProgramAnalyticsProps) {
  return (
    <PeekSection
      title="Análises do programa"
      description="Temas, periódicos, áreas, bolsas e artigos por estrato Qualis"
      icon={ChartColumnBig}
      open={open}
      onOpenChange={onOpenChange}
      expandLabel="Ver análises do programa"
    >
      {coverageNote && (
        <div
          role="note"
          className="mb-4 flex items-start gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
        >
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>{coverageNote}</span>
        </div>
      )}
      <ScopeAnalyticsGrid
        scope={{ graduate_program_id: [programId] }}
        yearStart={yearStart}
        yearEnd={yearEnd}
        onYearChange={onYearChange}
      />
    </PeekSection>
  );
}
