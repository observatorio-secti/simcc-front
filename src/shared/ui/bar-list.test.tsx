import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarList } from './bar-list';

const ITEMS = [
  { key: 'a', label: 'Exatas', value: 200 },
  { key: 'b', label: 'Humanas', value: 50 },
  { key: 'c', label: 'Saúde', value: 10 },
];

describe('BarList', () => {
  it('desenha a barra proporcional ao maior valor', () => {
    render(<BarList items={ITEMS} ariaLabel="Áreas" />);
    const fills = screen.getAllByTestId('bar-fill');
    expect(fills[0]).toHaveStyle({ width: '100%' });
    expect(fills[1]).toHaveStyle({ width: '25%' });
    expect(screen.getByText('200')).toBeInTheDocument();
  });

  it('respeita o limite de itens', () => {
    render(<BarList items={ITEMS} limit={2} ariaLabel="Áreas" />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByText('Saúde')).not.toBeInTheDocument();
  });
});
