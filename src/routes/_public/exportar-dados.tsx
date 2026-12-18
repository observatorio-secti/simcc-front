import { createFileRoute } from '@tanstack/react-router';
import { datasetCatalogQueryOptions } from '@/entities/dataset/queries';
import { datasetSearchSchema } from '@/entities/dataset/search';
import {
  DatasetBuilderPage,
  type SearchPatch,
} from '@/features/dataset-builder';

export const Route = createFileRoute('/_public/exportar-dados')({
  staticData: { crumb: 'Exportar dados' },
  validateSearch: datasetSearchSchema,
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(datasetCatalogQueryOptions());
  },
  component: ExportarDadosRoute,
});

function ExportarDadosRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  function handleChange(patch: SearchPatch) {
    void navigate({
      search: (prev) => ({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });
  }

  return <DatasetBuilderPage search={search} onSearchChange={handleChange} />;
}
