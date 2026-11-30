import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PeekSection } from './peek-section';

describe('PeekSection', () => {
  it('recolhida, não monta o conteúdo e o botão central pede para abrir', async () => {
    const onOpenChange = vi.fn();
    render(
      <PeekSection
        title="Análises"
        open={false}
        onOpenChange={onOpenChange}
        expandLabel="Ver análises (5 gráficos)"
      >
        <p>conteúdo pesado</p>
      </PeekSection>,
    );

    expect(screen.queryByText('conteúdo pesado')).not.toBeInTheDocument();
    const expand = screen.getByRole('button', {
      name: 'Ver análises (5 gráficos)',
    });
    expect(expand).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByText('Ver análises (5 gráficos)'),
    ).not.toBeInTheDocument();

    await userEvent.click(expand);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('aberta, mostra o conteúdo e o botão de recolher', async () => {
    const onOpenChange = vi.fn();
    render(
      <PeekSection
        title="Análises"
        open
        onOpenChange={onOpenChange}
        expandLabel="Ver análises"
      >
        <p>conteúdo pesado</p>
      </PeekSection>,
    );

    expect(screen.getByText('conteúdo pesado')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ver análises' }),
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Recolher' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
