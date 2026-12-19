import { useQuery } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import { datasetCatalogQueryOptions } from '@/entities/dataset/queries';
import { searchToSpec, type DatasetSearch } from '@/entities/dataset/search';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { SectionError } from '@/shared/ui/section-error';
import type { SearchPatch } from './builder-state';
import { ColumnPicker } from './column-picker';
import { ExportPanel } from './export-panel';
import { FiltersPanel } from './filters-panel';
import { GrainPicker } from './grain-picker';
import { PeriodAndSort } from './period-and-sort';
import { PreviewPanel } from './preview-panel';

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-0">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-3">{children}</CardContent>
    </Card>
  );
}

/**
 * Construtor de tabelas (`/exportar-dados`, ADR 0015). A configuração vive na
 * URL; a prévia usa a busca com atraso para não consultar a cada clique.
 */
export function DatasetBuilderPage({
  search: rawSearch,
  onSearchChange,
}: {
  search: DatasetSearch;
  onSearchChange: (patch: SearchPatch) => void;
}) {
  const catalog = useQuery(datasetCatalogQueryOptions());
  // Link sem `kind` no grão produção (ex.: bloco da MarIA): vale `article`,
  // como em `reconcile`, para seletor, colunas e prévia concordarem.
  const search = useMemo(
    () =>
      rawSearch.grain === 'production' && !rawSearch.kind
        ? { ...rawSearch, kind: 'article' as const }
        : rawSearch,
    [rawSearch],
  );
  const debouncedSearch = useDebouncedValue(search, 400);
  const specKey = JSON.stringify(searchToSpec(search));
  const debouncedSpecKey = JSON.stringify(searchToSpec(debouncedSearch));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
          Exportar dados
        </h1>
        <p className="text-sm text-muted-foreground">
          Monte uma tabela: escolha o que é cada linha, as colunas, os filtros e
          o período. A configuração fica no endereço da página e pode ser
          compartilhada.
        </p>
      </header>

      {catalog.isPending ? (
        <Skeleton className="h-80 w-full" />
      ) : catalog.isError ? (
        <SectionError
          title="Não foi possível carregar o catálogo"
          error={catalog.error}
          onRetry={() => void catalog.refetch()}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <Step title="1. O que é cada linha">
              <GrainPicker
                catalog={catalog.data}
                search={search}
                onChange={onSearchChange}
              />
            </Step>
            {search.grain && (
              <>
                <Step title="2. Colunas">
                  <ColumnPicker
                    catalog={catalog.data}
                    search={search}
                    onChange={onSearchChange}
                  />
                </Step>
                <Step title="3. Filtros">
                  <FiltersPanel
                    catalog={catalog.data}
                    search={search}
                    onChange={onSearchChange}
                  />
                </Step>
                <Step title="4. Período e ordem">
                  <PeriodAndSort
                    catalog={catalog.data}
                    search={search}
                    onChange={onSearchChange}
                  />
                </Step>
              </>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <Step title="Prévia">
              <PreviewPanel
                search={debouncedSearch}
                stale={debouncedSpecKey !== specKey}
              />
            </Step>
            <Step title="5. Formato e exportação">
              <ExportPanel
                key={specKey}
                catalog={catalog.data}
                search={search}
                onChange={onSearchChange}
              />
            </Step>
          </div>
        </div>
      )}
    </div>
  );
}
