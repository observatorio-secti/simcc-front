import type { DatasetCatalog, DatasetGrain } from '@/entities/dataset/model';
import type { DatasetSearch } from '@/entities/dataset/search';
import { PRODUCTION_REGISTRY } from '@/entities/production/registry';
import { cn } from '@/shared/lib/cn';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { selectGrain, selectKind, type SearchPatch } from './builder-state';

/** Passo 1: o que é cada linha da tabela, com os avisos do grão escolhido. */
export function GrainPicker({
  catalog,
  search,
  onChange,
}: {
  catalog: DatasetCatalog;
  search: DatasetSearch;
  onChange: (patch: SearchPatch) => void;
}) {
  const current = catalog.grains.find((grain) => grain.key === search.grain);
  const kinds = current?.kinds ?? [];
  const notices = current?.notices ?? [];

  return (
    <div className="flex flex-col gap-3">
      <div
        role="radiogroup"
        aria-label="O que é cada linha"
        className="grid gap-2"
      >
        {catalog.grains.map((grain) => {
          const selected = grain.key === search.grain;
          return (
            <button
              key={grain.key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() =>
                onChange(
                  selectGrain(search, catalog, grain.key as DatasetGrain),
                )
              }
              className={cn(
                'flex flex-col gap-0.5 rounded-md border bg-card px-3 py-2 text-left transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden',
                selected && 'border-eng-blue bg-secondary',
              )}
            >
              <span className="text-sm font-medium">{grain.label}</span>
              <span className="text-xs text-muted-foreground">
                {grain.description}
              </span>
            </button>
          );
        })}
      </div>

      {kinds.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span id="dataset-kind-label" className="text-sm font-medium">
            Tipo de produção
          </span>
          <Select
            value={search.kind ?? kinds[0]}
            onValueChange={(value) =>
              onChange(
                selectKind(search, catalog, value as (typeof kinds)[number]),
              )
            }
          >
            <SelectTrigger aria-labelledby="dataset-kind-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {kinds.map((kind) => (
                <SelectItem key={kind} value={kind}>
                  {PRODUCTION_REGISTRY[kind].title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {notices.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-muted-foreground">
          {notices.map((notice) => (
            <li key={notice}>{notice}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
