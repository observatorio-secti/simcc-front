import { columnsForGrain, type DatasetCatalog } from '@/entities/dataset/model';
import { parseList, type DatasetSearch } from '@/entities/dataset/search';
import { Checkbox } from '@/shared/ui/checkbox';
import { groupColumns, toggleColumn, type SearchPatch } from './builder-state';

/** Passo 2: colunas válidas para o grão, agrupadas. A ordem é a do clique. */
export function ColumnPicker({
  catalog,
  search,
  onChange,
}: {
  catalog: DatasetCatalog;
  search: DatasetSearch;
  onChange: (patch: SearchPatch) => void;
}) {
  if (!search.grain) return null;
  const selected = parseList(search.columns);
  const groups = groupColumns(
    columnsForGrain(catalog, search.grain, search.kind),
  );
  const full = selected.length >= catalog.max_columns;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-muted-foreground">
        {selected.length} de {catalog.max_columns} colunas. As colunas saem na
        ordem em que você as marca.
      </p>
      {groups.map(([group, columns]) => (
        <fieldset key={group} className="flex flex-col gap-1.5">
          <legend className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {group}
          </legend>
          {columns.map((column) => {
            const checked = selected.includes(column.key);
            const id = `dataset-column-${column.key}`;
            return (
              <label
                key={column.key}
                htmlFor={id}
                className="flex cursor-pointer items-start gap-2 text-sm"
              >
                <Checkbox
                  id={id}
                  checked={checked}
                  disabled={!checked && full}
                  onCheckedChange={() =>
                    onChange(toggleColumn(search, column.key))
                  }
                  className="mt-0.5"
                />
                <span className="flex flex-col">
                  <span>{column.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {column.notice ?? column.description}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
      ))}
    </div>
  );
}
