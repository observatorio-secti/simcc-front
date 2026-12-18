import { createFileRoute } from '@tanstack/react-router';
import { ProgramMetricsPage } from '@/features/graduate-programs/program-metrics-page';
import { programMetricsSearchSchema } from '@/features/graduate-programs/search';

export const Route = createFileRoute('/_public/pos-graduacao/$id/metricas')({
  staticData: { crumb: 'Métricas' },
  validateSearch: programMetricsSearchSchema,
  component: GraduateProgramMetricsRoute,
});

function GraduateProgramMetricsRoute() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  return <ProgramMetricsPage programId={id} search={search} />;
}
