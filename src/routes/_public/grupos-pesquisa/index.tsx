import { createFileRoute, redirect } from '@tanstack/react-router';
import { researchGroupListQueryOptions } from '@/entities/research-group/queries';
import { ResearchGroupsPage } from '@/features/research-groups/research-groups-page';
import {
  researchGroupsSearch,
  toOdaGroupQueryParams,
} from '@/features/research-groups/search';
import { firstParam, legacyParams } from '../../-redirects/legacy-params';

export const Route = createFileRoute('/_public/grupos-pesquisa/')({
  staticData: {
    crumb: 'Grupos de pesquisa',
    freshness: {
      mode: 'under-construction',
      message:
        'O monitoramento de atualização dos dados de grupos de pesquisa (ODA) está em construção até segunda ordem.',
    },
  },
  validateSearch: researchGroupsSearch.schema,
  search: {
    middlewares: researchGroupsSearch.middlewares,
  },
  loaderDeps: ({ search }) => toOdaGroupQueryParams(search),
  // Legado (V2): `/grupos-pesquisa?group_id=…` abria o grupo.
  beforeLoad: ({ location }) => {
    const id = firstParam(legacyParams(location.search), 'group_id');
    if (id) {
      throw redirect({
        to: '/grupos-pesquisa/$id',
        params: { id },
        search: {},
        replace: true,
      });
    }
  },
  loader: ({ context, deps }) =>
    context.queryClient.prefetchQuery(researchGroupListQueryOptions(deps)),
  component: ResearchGroupsPage,
});
