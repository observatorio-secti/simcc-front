import { createFileRoute, Outlet } from '@tanstack/react-router';
import { graduateProgramDetailQueryOptions } from '@/entities/graduate-program/queries';

export const Route = createFileRoute('/_public/pos-graduacao/$id')({
  staticData: { crumb: 'Programa de pós-graduação' },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(
      graduateProgramDetailQueryOptions(params.id),
    ),
  component: Outlet,
});
