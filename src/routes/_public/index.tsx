import { createFileRoute } from '@tanstack/react-router';
import { HomePage, homeSearchSchema } from '@/features/search';

export const Route = createFileRoute('/_public/')({
  validateSearch: homeSearchSchema,
  staticData: {
    crumb: 'Página inicial',
    freshness: {
      mode: 'sources',
      sources: ['lattes', 'capes', 'openalex', 'qualis', 'foment'],
      contextLabel: 'Base geral da plataforma',
    },
  },
  component: PublicHomeRoute,
});

function PublicHomeRoute() {
  const { q, type } = Route.useSearch();
  return <HomePage initialQuery={q} initialType={type} />;
}
