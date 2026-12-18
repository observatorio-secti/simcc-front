import { createFileRoute, Outlet } from '@tanstack/react-router';
import { DataFreshnessWidget } from '@/features/shell/data-freshness-widget';
import { PublicLayout } from '@/features/shell/public-layout';

export const Route = createFileRoute('/_public')({
  component: PublicLayoutRoute,
});

function PublicLayoutRoute() {
  return (
    <PublicLayout>
      <Outlet />
      <DataFreshnessWidget />
    </PublicLayout>
  );
}
