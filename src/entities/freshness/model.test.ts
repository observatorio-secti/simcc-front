import { describe, expect, it } from 'vitest';
import {
  cadenceLabel,
  computeOverallSeverity,
  evaluateSourceSeverity,
  evaluateTimestampSeverity,
  formatDateTime,
  formatFullDate,
  formatRelativeAge,
  formatShortDayMonth,
  type SourceFreshness,
} from './model';

const NOW = new Date('2026-12-18T12:00:00Z');

function hoursBefore(hours: number): string {
  return new Date(NOW.getTime() - hours * 3_600_000).toISOString();
}

function daysBefore(days: number): string {
  return hoursBefore(days * 24);
}

describe('evaluateTimestampSeverity', () => {
  it('retorna unknown para valores ausentes ou inválidos', () => {
    expect(evaluateTimestampSeverity('daily', null, NOW)).toBe('unknown');
    expect(evaluateTimestampSeverity('daily', undefined, NOW)).toBe('unknown');
    expect(evaluateTimestampSeverity('daily', '', NOW)).toBe('unknown');
    expect(evaluateTimestampSeverity('daily', 'data-invalida', NOW)).toBe(
      'unknown',
    );
  });

  it('avalia corretamente os limiares da cadência daily', () => {
    expect(evaluateTimestampSeverity('daily', hoursBefore(12), NOW)).toBe('ok');
    expect(evaluateTimestampSeverity('daily', hoursBefore(48), NOW)).toBe('ok');
    expect(evaluateTimestampSeverity('daily', hoursBefore(49), NOW)).toBe(
      'warning',
    );
    expect(evaluateTimestampSeverity('daily', daysBefore(7), NOW)).toBe(
      'warning',
    );
    expect(
      evaluateTimestampSeverity('daily', hoursBefore(7 * 24 + 1), NOW),
    ).toBe('stale');
  });

  it('avalia corretamente os limiares da cadência monthly', () => {
    expect(evaluateTimestampSeverity('monthly', daysBefore(35), NOW)).toBe(
      'ok',
    );
    expect(evaluateTimestampSeverity('monthly', daysBefore(36), NOW)).toBe(
      'warning',
    );
    expect(evaluateTimestampSeverity('monthly', daysBefore(60), NOW)).toBe(
      'warning',
    );
    expect(evaluateTimestampSeverity('monthly', daysBefore(61), NOW)).toBe(
      'stale',
    );
  });

  it('avalia corretamente os limiares da cadência semiannual', () => {
    expect(evaluateTimestampSeverity('semiannual', daysBefore(190), NOW)).toBe(
      'ok',
    );
    expect(evaluateTimestampSeverity('semiannual', daysBefore(191), NOW)).toBe(
      'warning',
    );
    expect(evaluateTimestampSeverity('semiannual', daysBefore(220), NOW)).toBe(
      'warning',
    );
    expect(evaluateTimestampSeverity('semiannual', daysBefore(221), NOW)).toBe(
      'stale',
    );
  });

  it('retorna ok para cadência manual quando há timestamp válido', () => {
    expect(evaluateTimestampSeverity('manual', daysBefore(400), NOW)).toBe(
      'ok',
    );
    expect(evaluateTimestampSeverity('manual', null, NOW)).toBe('unknown');
  });
});

describe('evaluateSourceSeverity', () => {
  it('escolhe a pior severidade entre collected_at e updated_at', () => {
    const source: SourceFreshness = {
      label: 'Lattes (CNPq)',
      cadence: 'daily',
      collected_at: hoursBefore(2),
      updated_at: daysBefore(10),
    };
    expect(evaluateSourceSeverity(source, NOW)).toBe('stale');

    const warningSource: SourceFreshness = {
      label: 'Lattes (CNPq)',
      cadence: 'daily',
      collected_at: daysBefore(3),
      updated_at: hoursBefore(4),
    };
    expect(evaluateSourceSeverity(warningSource, NOW)).toBe('warning');
  });

  it('avalia a data disponível quando apenas uma existe e retorna unknown se ambas faltam', () => {
    expect(
      evaluateSourceSeverity(
        {
          label: 'OpenAlex',
          cadence: 'monthly',
          collected_at: daysBefore(10),
          updated_at: null,
        },
        NOW,
      ),
    ).toBe('ok');

    expect(
      evaluateSourceSeverity(
        {
          label: 'OpenAlex',
          cadence: 'monthly',
          collected_at: null,
          updated_at: null,
        },
        NOW,
      ),
    ).toBe('unknown');
  });
});

describe('computeOverallSeverity', () => {
  it('segue a ordem stale > warning > ok > unknown incluindo dataAsOf diário', () => {
    const okSource: SourceFreshness = {
      label: 'Lattes',
      cadence: 'daily',
      collected_at: hoursBefore(4),
      updated_at: hoursBefore(4),
    };
    const unknownSource: SourceFreshness = {
      label: 'CAPES',
      cadence: 'semiannual',
      collected_at: null,
      updated_at: null,
    };

    expect(
      computeOverallSeverity([okSource, unknownSource], hoursBefore(5), NOW),
    ).toBe('ok');
    expect(computeOverallSeverity([okSource], daysBefore(4), NOW)).toBe(
      'warning',
    );
    expect(computeOverallSeverity([okSource], daysBefore(10), NOW)).toBe(
      'stale',
    );
    expect(computeOverallSeverity([unknownSource], null, NOW)).toBe('unknown');
  });
});

describe('formatadores pt-BR de freshness', () => {
  it('formata data curta, completa, data/hora e idade relativa', () => {
    expect(formatShortDayMonth('2026-12-18T02:45:00Z', 'UTC')).toBe('18/12');
    expect(formatShortDayMonth('2026-12-18')).toBe('18/12');
    expect(formatFullDate('2026-12-18T02:45:00Z', 'UTC')).toBe('18/12/2026');
    expect(formatDateTime('2026-12-18T02:45:00Z', 'UTC')).toBe(
      '18/12/2026 às 02:45',
    );
    expect(formatDateTime(null)).toBeNull();
    expect(formatFullDate('invalido')).toBeNull();

    expect(formatRelativeAge(hoursBefore(2), NOW)).toBe('hoje');
    expect(formatRelativeAge(daysBefore(1), NOW)).toBe('ontem');
    expect(formatRelativeAge(daysBefore(3), NOW)).toBe('há 3 dias');
    expect(formatRelativeAge(daysBefore(35), NOW)).toBe('há 1 mês');
    expect(formatRelativeAge(daysBefore(65), NOW)).toBe('há 2 meses');
    expect(formatRelativeAge(daysBefore(370), NOW)).toBe('há 1 ano');
    expect(formatRelativeAge(daysBefore(800), NOW)).toBe('há 2 anos');
    expect(formatRelativeAge(null, NOW)).toBeNull();
  });

  it('traduz rótulos de cadência', () => {
    expect(cadenceLabel('daily')).toBe('Diária');
    expect(cadenceLabel('monthly')).toBe('Mensal');
    expect(cadenceLabel('semiannual')).toBe('Semestral');
    expect(cadenceLabel('manual')).toBe('Manual');
  });
});
