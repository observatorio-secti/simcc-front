import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TermCloudSvg } from './term-cloud';
import {
  computeTermCloudLayout,
  TERM_CLOUD_HEIGHT,
  TERM_CLOUD_WIDTH,
} from './term-cloud-layout';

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

describe('computeTermCloudLayout', () => {
  it('posiciona termos de forma determinística respeitando limites do viewBox e maxTerms', () => {
    const layoutA = computeTermCloudLayout(SAMPLE_TERMS, { maxTerms: 4 });
    const layoutB = computeTermCloudLayout(SAMPLE_TERMS, { maxTerms: 4 });

    expect(layoutA).toHaveLength(4);
    expect(layoutA).toEqual(layoutB);

    for (const item of layoutA) {
      expect(item.x).toBeGreaterThan(0);
      expect(item.x).toBeLessThan(TERM_CLOUD_WIDTH);
      expect(item.y).toBeGreaterThan(0);
      expect(item.y).toBeLessThan(TERM_CLOUD_HEIGHT);
    }

    expect(layoutA[0]?.term).toBe('solos');
    expect(layoutA[0]!.fontSize).toBeGreaterThan(layoutA[3]!.fontSize);
  });

  it('ignora termos vazios e retorna vazio quando maxTerms <= 0', () => {
    expect(
      computeTermCloudLayout([{ term: '   ', label: '   ', frequency: 5 }]),
    ).toEqual([]);
    expect(computeTermCloudLayout(SAMPLE_TERMS, { maxTerms: 0 })).toEqual([]);
  });
});

describe('TermCloudSvg', () => {
  it('exibe o label acentuado e usa o term como chave', () => {
    render(<TermCloudSvg terms={SAMPLE_TERMS} />);

    expect(screen.getByText('irrigação')).toBeInTheDocument();
    expect(screen.queryByText('irrigacao')).not.toBeInTheDocument();
    expect(screen.getByText('água (3 ocorrências)')).toBeInTheDocument();
  });

  it('usa o term quando não há label', () => {
    render(<TermCloudSvg terms={[{ term: 'solos', frequency: 4 }]} />);

    expect(screen.getByText('solos')).toBeInTheDocument();
  });

  it('não renderiza nada sem termos', () => {
    const { container } = render(<TermCloudSvg terms={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
