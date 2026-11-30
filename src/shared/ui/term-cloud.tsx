import { useMemo } from 'react';
import { cn } from '@/shared/lib/cn';
import {
  computeTermCloudLayout,
  DEFAULT_MAX_TERMS,
  TERM_CLOUD_HEIGHT,
  TERM_CLOUD_WIDTH,
  type TermCloudInput,
} from './term-cloud-layout';

const countFormatter = new Intl.NumberFormat('pt-BR');

export interface TermCloudSvgProps {
  terms: readonly TermCloudInput[];
  maxTerms?: number;
  width?: number;
  height?: number;
  ariaLabel?: string;
  className?: string;
}

/**
 * Nuvem de termos em SVG, com layout determinístico (sem medir o DOM).
 * Não renderiza nada quando nenhum termo cabe.
 */
export function TermCloudSvg({
  terms,
  maxTerms = DEFAULT_MAX_TERMS,
  width = TERM_CLOUD_WIDTH,
  height = TERM_CLOUD_HEIGHT,
  ariaLabel = 'Nuvem de termos mais frequentes',
  className,
}: TermCloudSvgProps) {
  const placedTerms = useMemo(
    () => computeTermCloudLayout(terms, { maxTerms, width, height }),
    [terms, maxTerms, width, height],
  );

  if (placedTerms.length === 0) return null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel}
      className={cn('h-auto w-full select-none', className)}
    >
      {placedTerms.map((item) => (
        <g
          key={item.term}
          transform={`translate(${item.x}, ${item.y}) rotate(${item.rotate})`}
        >
          <title>{`${item.label} (${countFormatter.format(item.frequency)} ocorrências)`}</title>
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={item.fontSize}
            fontWeight={item.fontWeight}
            className={cn(
              'fill-current capitalize transition-opacity hover:opacity-75',
              item.colorClass,
            )}
          >
            {item.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
