import { useMutation } from '@tanstack/react-query';
import { Check, Copy, Download, FileCode2, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import type { DatasetCatalog } from '@/entities/dataset/model';
import { datasetExportMutationOptions } from '@/entities/dataset/queries';
import { searchToSpec, type DatasetSearch } from '@/entities/dataset/search';
import { useSession } from '@/entities/session';
import { errorMessage } from '@/shared/lib/error-message';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import type { SearchPatch } from './builder-state';

export const EXCEL_LIMIT_NOTICE =
  'O Excel aceita até 100 mil linhas nesta exportação e fica lento com muitos dados. Para volumes grandes, use CSV ou Parquet.';

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${units[unit]}`;
}

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateTime.format(date);
}

/** Só links http(s) viram âncora; o resto não é clicável. */
function safeHttpUrl(url: string): string | null {
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

async function copyLink(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    toast.success('Link copiado');
  } catch {
    toast.error('Não foi possível copiar o link');
  }
}

function FormatPicker({
  catalog,
  value,
  onChange,
}: {
  catalog: DatasetCatalog;
  value: string;
  onChange: (format: SearchPatch['format']) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div
        role="radiogroup"
        aria-label="Formato do arquivo"
        className="grid gap-2"
      >
        {catalog.formats.map((format) => {
          const selected = format.key === value;
          return (
            <button
              key={format.key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(format.key)}
              className={cn(
                'flex flex-col gap-0.5 rounded-md border bg-card px-3 py-2 text-left transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden',
                selected && 'border-eng-blue bg-secondary',
              )}
            >
              <span className="text-sm font-medium">{format.label}</span>
              <span className="text-xs text-muted-foreground">
                {format.description}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{EXCEL_LIMIT_NOTICE}</p>
      <Card className="gap-1 p-3">
        <p className="flex items-center gap-2 text-sm font-medium">
          <FileCode2 className="size-4 text-eng-blue" aria-hidden />
          Sobre o Parquet
        </p>
        <p className="text-xs text-muted-foreground">
          Arquivo bem menor que o CSV, que guarda os tipos das colunas. Ideal
          para quem vai programar (Python, R) ou enviar os dados para uma IA.
        </p>
      </Card>
    </div>
  );
}

/** Passo 5: formato e exportação (só admin). */
export function ExportPanel({
  catalog,
  search,
  onChange,
}: {
  catalog: DatasetCatalog;
  search: DatasetSearch;
  onChange: (patch: SearchPatch) => void;
}) {
  const { isAdmin, isAuthenticated, isIdpConfigured, login } = useSession();
  const exportMutation = useMutation(datasetExportMutationOptions());
  const spec = searchToSpec(search);
  const format = search.format ?? 'xlsx';
  const result = exportMutation.data;
  const href = result ? safeHttpUrl(result.url) : null;

  return (
    <div className="flex flex-col gap-4">
      <FormatPicker
        catalog={catalog}
        value={format}
        onChange={(next) => onChange({ format: next })}
      />

      {isAdmin ? (
        <Button
          type="button"
          disabled={!spec || exportMutation.isPending}
          onClick={() => spec && exportMutation.mutate({ spec, format })}
          className="w-fit"
        >
          <Download aria-hidden />
          {exportMutation.isPending ? 'Gerando arquivo…' : 'Exportar'}
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">
            Exportação disponível para administradores.
          </p>
          {!isAuthenticated && isIdpConfigured && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void login()}
            >
              <LogIn aria-hidden />
              Entrar
            </Button>
          )}
        </div>
      )}

      {exportMutation.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(exportMutation.error)}
        </p>
      )}

      {result && (
        <Card className="gap-2 p-4" data-slot="dataset-export-result">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Check className="size-4 text-eng-blue" aria-hidden />
            Arquivo pronto
          </p>
          <p className="text-xs text-muted-foreground">
            {result.rows.toLocaleString('pt-BR')} linhas ·{' '}
            {formatBytes(result.size_bytes)} · válido até{' '}
            {formatExpiry(result.expires_at)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {href ? (
              <Button asChild size="sm">
                <a href={href} download={result.file_name}>
                  <Download aria-hidden />
                  Baixar {result.file_name}
                </a>
              </Button>
            ) : (
              <span className="text-sm">{result.file_name}</span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void copyLink(result.url)}
            >
              <Copy aria-hidden />
              Copiar link
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            O link pode ser compartilhado enquanto for válido.
          </p>
        </Card>
      )}
    </div>
  );
}
