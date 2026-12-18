import { parseList, type DatasetSearch } from '@/entities/dataset/search';
import type { DatasetCatalog } from '@/entities/dataset/model';
import { Button } from '@/shared/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { YearFilter } from '@/shared/ui/year-filter';
import type { SearchPatch } from './builder-state';

const NO_SORT = '__none__';

/** Passo 4: janela de anos e ordenação por uma coluna escolhida. */
export function PeriodAndSort({
  catalog,
  search,
  onChange,
}: {
  catalog: DatasetCatalog;
  search: DatasetSearch;
  onChange: (patch: SearchPatch) => void;
}) {
  const selected = parseList(search.columns);
  const labels = new Map(
    catalog.columns.map((column) => [column.key, column.label]),
  );
  const order = search.sort_order ?? 'desc';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Período</span>
        <p className="text-xs text-muted-foreground">
          Vale para as métricas e, em produções, para o ano de cada linha.
        </p>
        <YearFilter
          yearStart={search.year_start}
          yearEnd={search.year_end}
          allowClearToAll
          onChange={({ yearStart, yearEnd }) =>
            onChange({ year_start: yearStart, year_end: yearEnd })
          }
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span id="dataset-sort-label" className="text-sm font-medium">
          Ordenar por
        </span>
        <div className="flex items-center gap-2">
          <Select
            value={search.sort_by ?? NO_SORT}
            onValueChange={(value) =>
              onChange(
                value === NO_SORT
                  ? { sort_by: undefined, sort_order: undefined }
                  : { sort_by: value },
              )
            }
          >
            <SelectTrigger
              aria-labelledby="dataset-sort-label"
              className="flex-1"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_SORT}>Sem ordenação</SelectItem>
              {selected.map((key) => (
                <SelectItem key={key} value={key}>
                  {labels.get(key) ?? key}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {search.sort_by && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onChange({ sort_order: order === 'desc' ? 'asc' : 'desc' })
              }
            >
              {order === 'desc' ? 'Maior primeiro' : 'Menor primeiro'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
