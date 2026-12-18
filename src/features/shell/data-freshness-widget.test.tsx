import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { simcc, type SimccMeta } from '@/api/simcc';
import { freshnessStore } from '@/entities/freshness';
import { DataFreshnessWidget } from './data-freshness-widget';

function isoHoursAgo(now: Date, hours: number): string {
  return new Date(now.getTime() - hours * 3_600_000).toISOString();
}

const baseMeta: SimccMeta = {
  took_ms: 15,
  cached: false,
  timestamp: '2026-12-18T14:00:00Z',
  data_as_of: '2026-12-18T12:00:00Z',
  sources: null,
};

function renderWidgetAt(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
    },
  });

  const rootRoute = createRootRoute({
    component: () => (
      <div>
        <Outlet />
        <DataFreshnessWidget />
      </div>
    ),
  });

  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    staticData: {
      freshness: {
        mode: 'sources',
        sources: ['lattes', 'capes', 'openalex', 'qualis', 'foment'],
        contextLabel: 'Base geral da plataforma',
      },
    },
    component: () => <div>Início</div>,
  });

  const groupsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/grupos-pesquisa',
    staticData: {
      freshness: {
        mode: 'under-construction',
        message:
          'O monitoramento de atualização dos dados de grupos de pesquisa (ODA) está em construção até segunda ordem.',
      },
    },
    component: () => <div>Grupos</div>,
  });

  const videosRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/videos',
    component: () => <div>Vídeos</div>,
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([homeRoute, groupsRoute, videosRoute]),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { user: userEvent.setup(), queryClient };
}

describe('DataFreshnessWidget', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('exibe estado ok com data curta e distingue coleta e atualização no popover', async () => {
    const now = new Date('2026-12-18T14:00:00Z');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);

    freshnessStore.ingestMeta({
      ...baseMeta,
      data_as_of: '2026-12-18T12:00:00Z',
      sources: {
        lattes: {
          label: 'Plataforma Lattes (CNPq)',
          cadence: 'daily',
          collected_at: '2026-12-18T11:30:00Z',
          updated_at: '2026-12-18T12:15:00Z',
        },
        capes: {
          label: 'Plataforma Sucupira (CAPES)',
          cadence: 'semiannual',
          collected_at: isoHoursAgo(now, 24 * 10),
          updated_at: isoHoursAgo(now, 24 * 9),
        },
        openalex: {
          label: 'OpenAlex',
          cadence: 'monthly',
          collected_at: isoHoursAgo(now, 24 * 5),
          updated_at: isoHoursAgo(now, 24 * 4),
        },
        qualis: {
          label: 'Qualis Periódicos (CAPES)',
          cadence: 'semiannual',
          collected_at: isoHoursAgo(now, 24 * 20),
          updated_at: isoHoursAgo(now, 24 * 18),
        },
        foment: {
          label: 'Bolsistas CNPq',
          cadence: 'semiannual',
          collected_at: isoHoursAgo(now, 24 * 15),
          updated_at: isoHoursAgo(now, 24 * 14),
        },
      },
    });

    const { user } = renderWidgetAt('/');

    const trigger = await screen.findByRole('button', {
      name: /base de 18\/12/i,
    });
    expect(trigger).toHaveAttribute('data-freshness-state', 'ok');

    await user.click(trigger);

    expect(
      await screen.findByText(/base geral da plataforma/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/última publicação no banco:/i),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Coletado na fonte:').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Atualizado no banco:').length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText('Plataforma Lattes (CNPq)')).toBeInTheDocument();
    expect(screen.getByText('Diária')).toBeInTheDocument();
  });

  it('exibe estado warning com animação pulse e motion-reduce', async () => {
    const now = new Date('2026-12-18T14:00:00Z');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);

    freshnessStore.ingestMeta({
      ...baseMeta,
      data_as_of: isoHoursAgo(now, 72),
      sources: {
        lattes: {
          label: 'Plataforma Lattes (CNPq)',
          cadence: 'daily',
          collected_at: isoHoursAgo(now, 72),
          updated_at: isoHoursAgo(now, 72),
        },
      },
    });

    renderWidgetAt('/');

    const trigger = await screen.findByRole('button', {
      name: /atualização atrasada/i,
    });
    expect(trigger).toHaveAttribute('data-freshness-state', 'warning');

    const dot = trigger.querySelector('[data-freshness-dot="warning"]');
    expect(dot).toHaveClass('animate-pulse', 'motion-reduce:animate-none');
  });

  it('exibe estado stale com radar ping e motion-reduce', async () => {
    const now = new Date('2026-12-18T14:00:00Z');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);

    freshnessStore.ingestMeta({
      ...baseMeta,
      data_as_of: isoHoursAgo(now, 24 * 12),
      sources: {
        lattes: {
          label: 'Plataforma Lattes (CNPq)',
          cadence: 'daily',
          collected_at: isoHoursAgo(now, 24 * 12),
          updated_at: isoHoursAgo(now, 24 * 12),
        },
      },
    });

    renderWidgetAt('/');

    const trigger = await screen.findByRole('button', {
      name: /dados desatualizados/i,
    });
    expect(trigger).toHaveAttribute('data-freshness-state', 'stale');

    const ping = trigger.querySelector('[data-freshness-ping]');
    expect(ping).toHaveClass('animate-ping', 'motion-reduce:animate-none');
  });

  it('exibe estado em construção em /grupos-pesquisa', async () => {
    const { user } = renderWidgetAt('/grupos-pesquisa');

    const trigger = await screen.findByRole('button', {
      name: /fontes em construção/i,
    });
    expect(trigger).toHaveAttribute(
      'data-freshness-state',
      'under-construction',
    );

    await user.click(trigger);

    expect(await screen.findByText('Em construção')).toBeInTheDocument();
    expect(
      screen.getByText(/monitoramento de atualização dos dados de grupos/i),
    ).toBeInTheDocument();
  });

  it('busca GET /v2/freshness de forma preguiçosa quando a store está vazia', async () => {
    const now = new Date('2026-12-18T14:00:00Z');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);

    const payload = {
      data: {
        published_at: '2026-12-18T12:00:00Z',
        sources: {
          lattes: {
            label: 'Plataforma Lattes (CNPq)',
            cadence: 'daily' as const,
            collected_at: isoHoursAgo(now, 4),
            updated_at: isoHoursAgo(now, 2),
          },
          capes: {
            label: 'Plataforma Sucupira (CAPES)',
            cadence: 'semiannual' as const,
            collected_at: isoHoursAgo(now, 24 * 10),
            updated_at: isoHoursAgo(now, 24 * 9),
          },
          openalex: {
            label: 'OpenAlex',
            cadence: 'monthly' as const,
            collected_at: isoHoursAgo(now, 24 * 5),
            updated_at: isoHoursAgo(now, 24 * 4),
          },
          qualis: {
            label: 'Qualis Periódicos (CAPES)',
            cadence: 'semiannual' as const,
            collected_at: isoHoursAgo(now, 24 * 20),
            updated_at: isoHoursAgo(now, 24 * 18),
          },
          foment: {
            label: 'Bolsistas CNPq',
            cadence: 'semiannual' as const,
            collected_at: isoHoursAgo(now, 24 * 15),
            updated_at: isoHoursAgo(now, 24 * 14),
          },
        },
      },
      meta: baseMeta,
    };

    const getSpy = vi.spyOn(simcc, 'GET').mockResolvedValueOnce({
      data: payload,
      response: new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    } as never);

    renderWidgetAt('/');

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(
        '/freshness',
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });
    expect(
      await screen.findByRole('button', { name: /base de 18\/12/i }),
    ).toBeInTheDocument();
  });

  it('fica oculto em rotas omitidas como /videos', async () => {
    renderWidgetAt('/videos');

    await screen.findByText('Vídeos');
    expect(
      screen.queryByRole('button', {
        name: /base|atualização|dados desatualizados|fontes em construção/i,
      }),
    ).not.toBeInTheDocument();
  });
});
