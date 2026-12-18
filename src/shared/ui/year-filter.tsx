import { useId, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import {
  isPresetActive,
  type YearRangePreset,
} from '@/shared/lib/capes-quadrennials';
import { getDefaultYearStart } from '@/shared/lib/search-params';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';

export interface YearFilterProps {
  yearStart?: number;
  yearEnd?: number;
  /** Ano inicial padrão restaurado ao limpar (padrão: `anoCorrente - 10`). */
  defaultYearStart?: number;
  /** Quando `true`, limpar restaura todo o período (`undefined`) em vez de `defaultYearStart`. */
  allowClearToAll?: boolean;
  /** Atalhos rápidos de período (ex.: quadrienais CAPES). */
  presets?: readonly YearRangePreset[];
  /** Rótulo exibido antes dos atalhos (padrão: `Quadrienais CAPES`). */
  presetsLabel?: string;
  /** Disposição dos atalhos e campos de ano (`stacked` padrão, `inline` em largura total). */
  layout?: 'stacked' | 'inline';
  onChange: (next: { yearStart?: number; yearEnd?: number }) => void;
}

interface DraftOverride {
  base: number | undefined;
  value: string;
}

function parseYearInput(value: string): number | undefined {
  const trimmed = value.trim();
  if (!/^\d{4}$/.test(trimmed)) return undefined;
  const parsed = Number(trimmed);
  if (parsed < 1900 || parsed > 2100) return undefined;
  return parsed;
}

function resolveDraftValue(
  propValue: number | undefined,
  override: DraftOverride | null,
): string {
  if (override && override.base === propValue) {
    return override.value;
  }
  return propValue !== undefined ? String(propValue) : '';
}

/** Filtro de intervalo de anos sincronizado com a URL (`year_start`, `year_end`). */
export function YearFilter({
  yearStart,
  yearEnd,
  defaultYearStart = getDefaultYearStart(),
  allowClearToAll = false,
  presets,
  presetsLabel = 'Quadrienais CAPES',
  layout = 'stacked',
  onChange,
}: YearFilterProps) {
  const baseId = useId();
  const startId = `${baseId}-year-start`;
  const endId = `${baseId}-year-end`;

  const [startOverride, setStartOverride] = useState<DraftOverride | null>(
    null,
  );
  const [endOverride, setEndOverride] = useState<DraftOverride | null>(null);

  const startValue = resolveDraftValue(yearStart, startOverride);
  const endValue = resolveDraftValue(yearEnd, endOverride);
  const clearYearStart = allowClearToAll ? undefined : defaultYearStart;
  const hasFilter = allowClearToAll
    ? yearStart !== undefined || yearEnd !== undefined
    : (yearStart !== undefined && yearStart !== defaultYearStart) ||
      yearEnd !== undefined;

  function applyRange(next: { yearStart?: number; yearEnd?: number }) {
    setStartOverride(null);
    setEndOverride(null);
    onChange(next);
  }

  function handleFieldChange(
    field: 'start' | 'end',
    raw: string,
    currentBase: number | undefined,
    setOverride: (next: DraftOverride | null) => void,
  ) {
    setOverride({ base: currentBase, value: raw });
    if (raw.trim() === '') {
      if (field === 'end' && currentBase !== undefined) {
        onChange({ yearStart, yearEnd: undefined });
      }
      return;
    }
    const parsed = parseYearInput(raw);
    if (parsed !== undefined) {
      onChange(
        field === 'start'
          ? { yearStart: parsed, yearEnd }
          : { yearStart, yearEnd: parsed },
      );
    }
  }

  function handleFieldBlur(
    value: string,
    setOverride: (next: DraftOverride | null) => void,
  ) {
    if (parseYearInput(value) === undefined) {
      setOverride(null);
    }
  }

  return (
    <div
      className={
        layout === 'inline'
          ? 'flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'
          : 'flex flex-col gap-3'
      }
    >
      {presets && presets.length > 0 && (
        <div
          role="group"
          aria-label={presetsLabel}
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="mr-1 text-xs font-medium text-muted-foreground">
            {presetsLabel}:
          </span>
          {presets.map((preset) => {
            const active = isPresetActive(preset, yearStart, yearEnd);
            return (
              <Button
                key={preset.id}
                type="button"
                size="sm"
                variant={active ? 'default' : 'outline'}
                aria-pressed={active}
                title={preset.description}
                onClick={() =>
                  applyRange({
                    yearStart: preset.yearStart,
                    yearEnd: preset.yearEnd,
                  })
                }
              >
                {preset.label}
              </Button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={startId}
            className="flex items-center gap-1.5 text-sm font-medium"
          >
            <Calendar className="size-4 text-muted-foreground" aria-hidden />
            Ano inicial
          </label>
          <Input
            id={startId}
            type="number"
            inputMode="numeric"
            min={1900}
            max={2100}
            placeholder={
              allowClearToAll ? 'Ex.: 2021' : `Ex.: ${defaultYearStart}`
            }
            value={startValue}
            onChange={(event) =>
              handleFieldChange(
                'start',
                event.target.value,
                yearStart,
                setStartOverride,
              )
            }
            onBlur={() => handleFieldBlur(startValue, setStartOverride)}
            className="h-9 w-28"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={endId}
            className="text-sm font-medium text-muted-foreground"
          >
            Ano final
          </label>
          <Input
            id={endId}
            type="number"
            inputMode="numeric"
            min={1900}
            max={2100}
            placeholder={`Ex.: ${new Date().getFullYear()}`}
            value={endValue}
            onChange={(event) =>
              handleFieldChange(
                'end',
                event.target.value,
                yearEnd,
                setEndOverride,
              )
            }
            onBlur={() => handleFieldBlur(endValue, setEndOverride)}
            className="h-9 w-28"
          />
        </div>

        {hasFilter && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              applyRange({
                yearStart: clearYearStart,
                yearEnd: undefined,
              })
            }
          >
            <X aria-hidden />
            Limpar anos
          </Button>
        )}
      </div>
    </div>
  );
}
