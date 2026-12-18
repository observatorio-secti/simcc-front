import { useSyncExternalStore } from 'react';
import { subscribeSimccMeta, type SimccMeta } from '@/api/simcc';
import type { FreshnessData, SourceFreshness } from './model';

export interface FreshnessSnapshot {
  dataAsOf: string | null;
  sources: Record<string, SourceFreshness> | null;
  updatedAtMs: number | null;
}

const INITIAL_SNAPSHOT: FreshnessSnapshot = {
  dataAsOf: null,
  sources: null,
  updatedAtMs: null,
};

function isSourcesRecord(
  value: unknown,
): value is Record<string, SourceFreshness> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function areSourceEntriesEqual(
  a: SourceFreshness | undefined,
  b: SourceFreshness | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.label === b.label &&
    a.cadence === b.cadence &&
    (a.collected_at ?? null) === (b.collected_at ?? null) &&
    (a.updated_at ?? null) === (b.updated_at ?? null)
  );
}

function areSourcesEqual(
  a: Record<string, SourceFreshness> | null,
  b: Record<string, SourceFreshness> | null,
): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!areSourceEntriesEqual(a[key], b[key])) return false;
  }
  return true;
}

/**
 * Cria uma store em memória para o frescor das fontes alimentada por `meta`
 * das respostas da v2 e por `GET /freshness`.
 */
export function createFreshnessStore() {
  let snapshot: FreshnessSnapshot = INITIAL_SNAPSHOT;
  const listeners = new Set<() => void>();

  function emit() {
    listeners.forEach((listener) => listener());
  }

  function applyUpdate(
    nextDataAsOf: string | null,
    nextSources: Record<string, SourceFreshness> | null,
  ) {
    if (
      nextDataAsOf === snapshot.dataAsOf &&
      areSourcesEqual(snapshot.sources, nextSources)
    ) {
      return;
    }

    snapshot = {
      dataAsOf: nextDataAsOf,
      sources: nextSources,
      updatedAtMs: Date.now(),
    };
    emit();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function getSnapshot(): FreshnessSnapshot {
    return snapshot;
  }

  function ingestMeta(meta: Partial<SimccMeta> | null | undefined) {
    if (!meta || typeof meta !== 'object') return;
    const nextDataAsOf =
      typeof meta.data_as_of === 'string' ? meta.data_as_of : snapshot.dataAsOf;
    const nextSources = isSourcesRecord(meta.sources)
      ? meta.sources
      : snapshot.sources;
    applyUpdate(nextDataAsOf, nextSources);
  }

  function ingestFreshnessData(data: FreshnessData | null | undefined) {
    if (!data || typeof data !== 'object') return;
    const nextDataAsOf =
      typeof data.published_at === 'string'
        ? data.published_at
        : snapshot.dataAsOf;
    const nextSources = isSourcesRecord(data.sources)
      ? data.sources
      : snapshot.sources;
    applyUpdate(nextDataAsOf, nextSources);
  }

  function reset() {
    if (
      snapshot.dataAsOf === null &&
      snapshot.sources === null &&
      snapshot.updatedAtMs === null
    ) {
      return;
    }
    snapshot = INITIAL_SNAPSHOT;
    emit();
  }

  return {
    subscribe,
    getSnapshot,
    ingestMeta,
    ingestFreshnessData,
    reset,
  };
}

export type FreshnessStore = ReturnType<typeof createFreshnessStore>;

export const freshnessStore = createFreshnessStore();

subscribeSimccMeta((meta) => {
  freshnessStore.ingestMeta(meta);
});

/** Lê o snapshot reativo de frescor via `useSyncExternalStore`. */
export function useFreshnessSnapshot(
  store: FreshnessStore = freshnessStore,
): FreshnessSnapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
