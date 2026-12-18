import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { isApiError } from '@/api/errors';
import { datasetPreviewQueryOptions } from '@/entities/dataset/queries';
import { searchToSpec, type DatasetSearch } from '@/entities/dataset/search';
import { DatasetTable } from '@/entities/dataset/ui/dataset-table';
import { cn } from '@/shared/lib/cn';
import { EmptyState } from '@/shared/ui/empty-state';
import { SectionError } from '@/shared/ui/section-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { Table } from 'lucide-react';
import type { DatasetSpec } from '@/entities/dataset/model';

const numberFormat = new Intl.NumberFormat('pt-BR');

/** Erro 422 do backend: a mensagem e, se houver, o que cada campo recusou. */
function PreviewError({ error }: { error: unknown }) {
  if (!isApiError(error) || error.status !== 422) {
    return (
      <SectionError title="Não foi possível montar a prévia" error={error} />
    );
  }
  const extras = [
    ...new Set(
      error.details
        .map((detail) => detail.message)
        .filter((message) => message !== error.message),
    ),
  ];
  return (
    <div
      role="alert"
      className="flex flex-col gap-1 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"
    >
      <p className="font-medium text-destructive">
        Esta configuração não é válida
      </p>
      <p className="text-muted-foreground">{error.message}</p>
      {extras.length > 0 && (
        <ul className="list-disc pl-4 text-muted-foreground">
          {extras.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PreviewResult({ spec, stale }: { spec: DatasetSpec; stale: boolean }) {
  const { data, isPending, isError, error, isPlaceholderData } = useQuery({
    ...datasetPreviewQueryOptions(spec),
    placeholderData: keepPreviousData,
  });

  if (isPending) return <Skeleton className="h-56 w-full" />;
  if (isError) return <PreviewError error={error} />;

  return (
    <div
      className={cn(
        'flex flex-col gap-3 transition-opacity',
        (stale || isPlaceholderData) && 'opacity-60',
      )}
    >
      <p className="text-sm">
        <strong>{numberFormat.format(data.total_rows)}</strong>{' '}
        {data.total_rows === 1 ? 'linha' : 'linhas'} no arquivo
        {data.rows.length < data.total_rows &&
          `. A prévia mostra as primeiras ${numberFormat.format(data.rows.length)}.`}
      </p>
      {data.notices && data.notices.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-muted-foreground">
          {data.notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      )}
      <div className="max-h-[28rem] overflow-auto rounded-md border">
        <DatasetTable columns={data.columns} rows={data.rows} />
      </div>
    </div>
  );
}

/** Prévia da tabela. Recebe a busca já com atraso (debounce) da página. */
export function PreviewPanel({
  search,
  stale,
}: {
  search: DatasetSearch;
  /** A URL já mudou, mas a prévia ainda é a da configuração anterior. */
  stale: boolean;
}) {
  const spec = searchToSpec(search);
  if (!spec) {
    return (
      <EmptyState
        icon={Table}
        title="Monte a tabela"
        description="Escolha o que é cada linha e marque ao menos uma coluna para ver a prévia."
      />
    );
  }
  return <PreviewResult spec={spec} stale={stale} />;
}
