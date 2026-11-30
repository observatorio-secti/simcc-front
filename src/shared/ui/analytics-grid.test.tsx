import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AnalyticsGrid, type AnalyticsSlot } from './analytics-grid';

function slot(
  key: string,
  span: AnalyticsSlot['span'],
  status: AnalyticsSlot['status'],
): AnalyticsSlot {
  return { key, title: key, span, status, content: <p>{`dados ${key}`}</p> };
}

function cardOf(key: string) {
  return document.querySelector(`[data-slot-key="${key}"]`);
}

describe('AnalyticsGrid', () => {
  it('mantém as larguras quando a linha está completa', () => {
    render(
      <AnalyticsGrid rows={[[slot('a', 7, 'ready'), slot('b', 5, 'ready')]]} />,
    );
    expect(cardOf('a')).toHaveClass('lg:col-span-7');
    expect(cardOf('b')).toHaveClass('lg:col-span-5');
  });

  it('tira o gráfico vazio e estica o vizinho para a linha inteira', () => {
    render(
      <AnalyticsGrid rows={[[slot('a', 6, 'ready'), slot('b', 6, 'empty')]]} />,
    );
    expect(cardOf('b')).toBeNull();
    expect(cardOf('a')).toHaveClass('lg:col-span-12');
  });

  it('mostra carregamento por card e o estado vazio quando tudo está vazio', () => {
    const { rerender } = render(
      <AnalyticsGrid rows={[[slot('a', 12, 'loading')]]} />,
    );
    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
    expect(screen.queryByText('dados a')).not.toBeInTheDocument();

    rerender(
      <AnalyticsGrid
        rows={[[slot('a', 12, 'empty')]]}
        emptyState={<p>sem dados</p>}
      />,
    );
    expect(screen.getByText('sem dados')).toBeInTheDocument();
  });
});
