import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TermCloud } from './term-cloud';

const SAMPLE_TERMS = [
  { term: 'solos', label: 'solos', frequency: 24 },
  { term: 'irrigacao', label: 'irrigação', frequency: 18 },
  {
    term: 'sensoriamento remoto',
    label: 'sensoriamento remoto',
    frequency: 14,
  },
  { term: 'redes', label: 'redes', frequency: 9 },
  { term: 'clima', label: 'clima', frequency: 6 },
  { term: 'agua', label: 'água', frequency: 3 },
];

describe('TermCloud', () => {
  it('renderiza nuvem SVG com termos e tooltip de frequência', () => {
    render(<TermCloud terms={SAMPLE_TERMS} />);

    expect(
      screen.getByRole('img', {
        name: /Nuvem de termos mais frequentes/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('solos')).toBeInTheDocument();
    expect(screen.getByText('redes')).toBeInTheDocument();
    expect(screen.getByText('solos (24 ocorrências)')).toBeInTheDocument();
  });

  it('limita a quantidade de termos exibidos via maxTerms', () => {
    render(<TermCloud terms={SAMPLE_TERMS} maxTerms={2} />);

    expect(screen.getByText('solos')).toBeInTheDocument();
    expect(screen.getByText('irrigação')).toBeInTheDocument();
    expect(screen.queryByText('água')).not.toBeInTheDocument();
  });

  it('não renderiza nada em erro ou lista vazia e exibe skeleton no carregamento', () => {
    const { container, rerender } = render(<TermCloud terms={[]} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<TermCloud terms={SAMPLE_TERMS} isError />);
    expect(container).toBeEmptyDOMElement();

    rerender(<TermCloud terms={[]} isLoading />);
    expect(screen.getByText('Nuvem de termos')).toBeInTheDocument();
  });
});
