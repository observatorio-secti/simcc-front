import { cn } from '@/shared/lib/cn';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';

const numberFormat = new Intl.NumberFormat('pt-BR');

export interface DatasetTableColumn {
  key: string;
  label: string;
  type?: string;
}

const isNumeric = (column: DatasetTableColumn) =>
  column.type === 'integer' || column.type === 'number';

/** Valor de uma célula: lista com "; ", número em pt-BR, ano sem milhar. */
function formatDatasetCell(value: unknown, column: DatasetTableColumn): string {
  if (value == null || value === '') return '—';
  if (Array.isArray(value)) return value.join('; ') || '—';
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  if (typeof value === 'number') {
    return /year$/.test(column.key)
      ? String(value)
      : numberFormat.format(value);
  }
  return String(value);
}

/** Tabela da prévia do construtor e do bloco `dataset` da MarIA. */
export function DatasetTable({
  columns,
  rows,
  className,
}: {
  columns: readonly DatasetTableColumn[];
  rows: readonly Record<string, unknown>[];
  className?: string;
}) {
  return (
    <Table className={className}>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead
              key={column.key}
              className={cn(isNumeric(column) && 'text-right')}
            >
              {column.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, index) => (
          <TableRow key={index}>
            {columns.map((column) => (
              <TableCell
                key={column.key}
                className={cn(isNumeric(column) && 'text-right tabular-nums')}
              >
                {formatDatasetCell(row[column.key], column)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
