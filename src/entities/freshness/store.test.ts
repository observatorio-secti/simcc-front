import { describe, expect, it, vi } from 'vitest';
import { simcc, unwrap, type SimccMeta } from '@/api/simcc';
import { createFreshnessStore, freshnessStore } from './store';

const sampleMeta: SimccMeta = {
  took_ms: 42,
  cached: false,
  timestamp: '2026-11-20T14:00:00Z',
  data_as_of: '2026-11-20T03:00:00Z',
  sources: {
    lattes: {
      label: 'Lattes (CNPq)',
      cadence: 'daily',
      collected_at: '2026-11-20T01:30:00Z',
      updated_at: '2026-11-20T03:00:00Z',
    },
    capes: {
      label: 'CAPES',
      cadence: 'monthly',
      collected_at: '2026-11-01T02:00:00Z',
      updated_at: '2026-11-01T04:00:00Z',
    },
  },
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('freshnessStore', () => {
  it('captura automaticamente meta.data_as_of e meta.sources via unwrap(simcc.GET(...))', async () => {
    expect(freshnessStore.getSnapshot().sources).toBeNull();

    await unwrap(
      simcc.GET('/researcher', {
        fetch: async () => jsonResponse({ data: [], meta: sampleMeta }),
      }),
    );

    const snap = freshnessStore.getSnapshot();
    expect(snap.dataAsOf).toBe(sampleMeta.data_as_of);
    expect(snap.sources).toEqual(sampleMeta.sources);
    expect(snap.updatedAtMs).not.toBeNull();
  });

  it('preserva sources anteriores quando uma resposta traz meta parcial e evita notificações redundantes', () => {
    const store = createFreshnessStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.ingestMeta(sampleMeta);
    expect(listener).toHaveBeenCalledTimes(1);

    // Mesmos valores não notificam novamente.
    store.ingestMeta({ ...sampleMeta });
    expect(listener).toHaveBeenCalledTimes(1);

    // Meta parcial sem `sources` mantém o mapa anterior.
    store.ingestMeta({
      took_ms: 12,
      cached: true,
      timestamp: '2026-11-21T10:00:00Z',
      data_as_of: '2026-11-21T03:00:00Z',
      sources: null,
    });
    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.getSnapshot().dataAsOf).toBe('2026-11-21T03:00:00Z');
    expect(store.getSnapshot().sources).toEqual(sampleMeta.sources);

    // Meta sem data_as_of e sem sources mantém tudo igual sem notificar.
    store.ingestMeta({
      took_ms: 5,
      cached: false,
      timestamp: '2026-11-21T10:01:00Z',
    });
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
  });

  it('aceita dados de GET /freshness e limpa estado no reset()', async () => {
    const payload = {
      data: {
        published_at: '2026-12-18T03:00:00Z',
        sources: {
          lattes: {
            label: 'Plataforma Lattes (CNPq)',
            cadence: 'daily' as const,
            collected_at: '2026-12-18T01:00:00Z',
            updated_at: '2026-12-18T03:00:00Z',
          },
        },
      },
      meta: {
        ...sampleMeta,
        data_as_of: '2026-12-18T03:00:00Z',
        sources: null,
      },
    };

    const store = createFreshnessStore();
    const res = await unwrap(
      simcc.GET('/freshness', {
        fetch: async () => jsonResponse(payload),
      }),
    );
    store.ingestFreshnessData(res.data);

    expect(store.getSnapshot().dataAsOf).toBe('2026-12-18T03:00:00Z');
    expect(store.getSnapshot().sources?.lattes?.cadence).toBe('daily');

    store.reset();
    expect(store.getSnapshot()).toEqual({
      dataAsOf: null,
      sources: null,
      updatedAtMs: null,
    });
  });
});
