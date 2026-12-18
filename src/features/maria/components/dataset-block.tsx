import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { specToSearch } from '@/entities/dataset/search';
import { DatasetTable } from '@/entities/dataset/ui/dataset-table';
import { Button } from '@/shared/ui/button';
import { BlockCard, BlockTitle } from './block-parts';
import { datasetBlockSchema } from './dataset-block-schema';

// Bloco `dataset` da MarIA (ADR 0015): resumo e prévia curta de uma tabela do
// construtor. Bloco inválido é ignorado como os tipos desconhecidos.

const numberFormat = new Intl.NumberFormat('pt-BR');

export function DatasetBlockView({ block }: { block: unknown }) {
  const parsed = datasetBlockSchema.safeParse(block);
  if (!parsed.success) return null;
  const { title, spec, columns, rows, total_rows, notices } = parsed.data;

  return (
    <BlockCard slot="maria-dataset">
      <BlockTitle>{title}</BlockTitle>
      <p className="text-sm">
        <strong>{numberFormat.format(total_rows)}</strong>{' '}
        {total_rows === 1 ? 'linha' : 'linhas'}
        {rows.length < total_rows &&
          `. Mostrando as primeiras ${numberFormat.format(rows.length)}.`}
      </p>
      <div className="overflow-x-auto rounded-md border">
        <DatasetTable columns={columns} rows={rows} />
      </div>
      {notices.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-muted-foreground">
          {notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      )}
      <Button asChild variant="outline" size="sm" className="w-fit">
        <Link to="/exportar-dados" search={specToSearch(spec)}>
          Abrir no construtor
          <ArrowRight aria-hidden />
        </Link>
      </Button>
    </BlockCard>
  );
}
