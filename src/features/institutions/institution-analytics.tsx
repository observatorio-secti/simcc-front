import { ChartColumnBig } from 'lucide-react';
import {
  SCOPE_ANALYTICS_CHART_COUNT,
  ScopeAnalyticsGrid,
  type ScholarshipBreakdownEntry,
} from '@/entities/production/ui/scope-analytics-grid';
import { PeekSection } from '@/shared/ui/peek-section';

export interface InstitutionAnalyticsProps {
  institutionId: string;
  /** `scholarships` do detalhe: evita uma requisição só para as bolsas. */
  scholarshipBreakdown: readonly ScholarshipBreakdownEntry[];
  scholarshipHolders: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Seção "Análises" do detalhe da instituição, recolhida até o clique. */
export function InstitutionAnalytics({
  institutionId,
  scholarshipBreakdown,
  scholarshipHolders,
  open,
  onOpenChange,
}: InstitutionAnalyticsProps) {
  return (
    <PeekSection
      title="Análises da instituição"
      description="Temas, periódicos, áreas, bolsas e artigos por estrato Qualis"
      icon={ChartColumnBig}
      open={open}
      onOpenChange={onOpenChange}
      expandLabel={`Ver análises (${SCOPE_ANALYTICS_CHART_COUNT} gráficos)`}
    >
      <ScopeAnalyticsGrid
        scope={{ institution_id: [institutionId] }}
        scholarshipBreakdown={scholarshipBreakdown}
        scholarshipHolders={scholarshipHolders}
      />
    </PeekSection>
  );
}
