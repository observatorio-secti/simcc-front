import { ChartColumnBig } from 'lucide-react';
import { ScopeAnalyticsGrid } from '@/entities/production/ui/scope-analytics-grid';
import { PeekSection } from '@/shared/ui/peek-section';

export interface InstitutionAnalyticsProps {
  institutionId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  yearStart?: number;
  yearEnd?: number;
  onYearChange?: (next: { yearStart?: number; yearEnd?: number }) => void;
}

/**
 * Seção "Análises" do detalhe da instituição, recolhida até o clique. Sem o
 * gráfico de bolsas: o cartão "Bolsistas de produtividade" já detalha por tipo.
 */
export function InstitutionAnalytics({
  institutionId,
  open,
  onOpenChange,
  yearStart,
  yearEnd,
  onYearChange,
}: InstitutionAnalyticsProps) {
  return (
    <PeekSection
      title="Análises da instituição"
      description="Temas, periódicos, áreas e artigos por estrato Qualis"
      icon={ChartColumnBig}
      open={open}
      onOpenChange={onOpenChange}
      expandLabel="Ver análises da instituição"
    >
      <ScopeAnalyticsGrid
        scope={{ institution_id: [institutionId] }}
        showScholarships={false}
        yearStart={yearStart}
        yearEnd={yearEnd}
        onYearChange={onYearChange}
      />
    </PeekSection>
  );
}
