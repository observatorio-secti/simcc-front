/** Preset de intervalo de anos (ex.: avaliação quadrienal da CAPES). */
export interface YearRangePreset {
  id: string;
  label: string;
  yearStart?: number;
  yearEnd?: number;
  description?: string;
}

/** Períodos oficiais das avaliações quadrienais da CAPES. */
export const CAPES_QUADRENNIALS: readonly YearRangePreset[] = [
  {
    id: '2025-2028',
    label: '2025–2028',
    yearStart: 2025,
    yearEnd: 2028,
    description: 'Quadrienal CAPES em curso',
  },
  {
    id: '2021-2024',
    label: '2021–2024',
    yearStart: 2021,
    yearEnd: 2024,
    description: 'Quadrienal CAPES 2021–2024',
  },
  {
    id: '2017-2020',
    label: '2017–2020',
    yearStart: 2017,
    yearEnd: 2020,
    description: 'Quadrienal CAPES 2017–2020',
  },
  {
    id: '2013-2016',
    label: '2013–2016',
    yearStart: 2013,
    yearEnd: 2016,
    description: 'Quadrienal CAPES 2013–2016',
  },
] as const;

export const ALL_PERIOD_PRESET: YearRangePreset = {
  id: 'all',
  label: 'Todo o período',
  yearStart: undefined,
  yearEnd: undefined,
  description: 'Todo o histórico disponível',
};

/** Verifica se o intervalo atual corresponde exatamente a um preset. */
export function isPresetActive(
  preset: YearRangePreset,
  yearStart?: number,
  yearEnd?: number,
): boolean {
  return preset.yearStart === yearStart && preset.yearEnd === yearEnd;
}

/** Retorna o preset correspondente ao intervalo, se houver. */
export function matchYearRangePreset(
  presets: readonly YearRangePreset[],
  yearStart?: number,
  yearEnd?: number,
): YearRangePreset | undefined {
  return presets.find((preset) => isPresetActive(preset, yearStart, yearEnd));
}

/** Texto legível para o período selecionado. */
export function formatAnalyticsPeriodLabel(
  yearStart?: number,
  yearEnd?: number,
): string {
  const quadrennial = matchYearRangePreset(
    CAPES_QUADRENNIALS,
    yearStart,
    yearEnd,
  );
  if (quadrennial) {
    return `${quadrennial.label} (Quadrienal CAPES)`;
  }
  if (yearStart !== undefined && yearEnd !== undefined) {
    return yearStart === yearEnd
      ? `Ano ${yearStart}`
      : `${yearStart}–${yearEnd}`;
  }
  if (yearStart !== undefined) {
    return `A partir de ${yearStart}`;
  }
  if (yearEnd !== undefined) {
    return `Até ${yearEnd}`;
  }
  return 'Todo o histórico';
}
