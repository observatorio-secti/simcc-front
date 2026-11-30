import { ChartColumnBig } from 'lucide-react';
import {
  SCOPE_ANALYTICS_CHART_COUNT,
  ScopeAnalyticsGrid,
} from '@/entities/production/ui/scope-analytics-grid';
import { PeekSection } from '@/shared/ui/peek-section';

export interface ProgramAnalyticsProps {
  programId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Seção "Análises" do detalhe do programa, recolhida até o clique. */
export function ProgramAnalytics({
  programId,
  open,
  onOpenChange,
}: ProgramAnalyticsProps) {
  return (
    <PeekSection
      title="Análises do programa"
      description="Temas, periódicos, áreas, bolsas e artigos por estrato Qualis"
      icon={ChartColumnBig}
      open={open}
      onOpenChange={onOpenChange}
      expandLabel={`Ver análises (${SCOPE_ANALYTICS_CHART_COUNT} gráficos)`}
    >
      <ScopeAnalyticsGrid scope={{ graduate_program_id: [programId] }} />
    </PeekSection>
  );
}
