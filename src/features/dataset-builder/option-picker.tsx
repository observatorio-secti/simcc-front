import { X } from 'lucide-react';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Skeleton } from '@/shared/ui/skeleton';

export interface PickerOption {
  value: string;
  label: string;
}

/** Lista de opções marcáveis, com busca opcional e chips dos já escolhidos. */
export function OptionPicker({
  label,
  description,
  options,
  selected,
  selectedLabels = {},
  onChange,
  query,
  onQueryChange,
  loading = false,
  failed = false,
}: {
  label: string;
  description?: string;
  options: readonly PickerOption[];
  selected: readonly string[];
  /** Rótulos dos escolhidos que não estão em `options` (busca em andamento). */
  selectedLabels?: Record<string, string>;
  onChange: (values: string[]) => void;
  query?: string;
  onQueryChange?: (query: string) => void;
  loading?: boolean;
  failed?: boolean;
}) {
  const known = new Map(options.map((option) => [option.value, option.label]));
  const toggle = (value: string) =>
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    );

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">{label}</legend>
      {description && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {selected.map((value) => (
            <li key={value}>
              <button
                type="button"
                onClick={() => toggle(value)}
                aria-label={`Remover ${known.get(value) ?? selectedLabels[value] ?? value}`}
                className="inline-flex items-center gap-1 rounded-full border bg-secondary px-2 py-0.5 text-xs hover:bg-accent"
              >
                {known.get(value) ?? selectedLabels[value] ?? value}
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {onQueryChange && (
        <Input
          value={query ?? ''}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={`Buscar ${label.toLowerCase()}`}
          aria-label={`Buscar ${label.toLowerCase()}`}
          className="h-9"
        />
      )}
      {loading ? (
        <Skeleton className="h-16 w-full" />
      ) : failed ? (
        <p className="text-xs text-destructive">
          Não foi possível carregar as opções.
        </p>
      ) : (
        <div className="flex max-h-44 flex-col gap-1.5 overflow-y-auto pr-1">
          {options.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Nenhuma opção encontrada.
            </p>
          )}
          {options.map((option) => {
            const id = `dataset-option-${label}-${option.value}`;
            return (
              <label
                key={option.value}
                htmlFor={id}
                className="flex cursor-pointer items-start gap-2 text-sm"
              >
                <Checkbox
                  id={id}
                  checked={selected.includes(option.value)}
                  onCheckedChange={() => toggle(option.value)}
                  className="mt-0.5"
                />
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
