import { ChartColumnBig } from 'lucide-react';
import { ScopeAnalyticsGrid } from '@/entities/production/ui/scope-analytics-grid';
import { PeekSection } from '@/shared/ui/peek-section';

export interface ProgramAnalyticsProps {
  programId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  yearStart?: number;
  yearEnd?: number;
  onYearChange?: (next: { yearStart?: number; yearEnd?: number }) => void;
}

/** Seção "Análises" do detalhe do programa, recolhida até o clique. */
export function ProgramAnalytics({
  programId,
  open,
  onOpenChange,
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
      <ScopeAnalyticsGrid
        scope={{ graduate_program_id: [programId] }}
        yearStart={yearStart}
        yearEnd={yearEnd}
        onYearChange={onYearChange}
      />
    </PeekSection>
  );
}
