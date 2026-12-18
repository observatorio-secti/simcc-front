import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { cn } from '@/shared/lib/cn';

/**
 * Classes padrão da grade fluida de pesquisadores (`PersonCard`).
 * Mantém 2 colunas no mobile e adapta automaticamente o número de colunas
 * a partir de `sm` conforme a largura disponível do contêiner.
 */
export const PERSON_GRID_CLASS =
  'grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]';

export type PersonGridProps<T extends ElementType = 'div'> = {
  as?: T;
} & ComponentPropsWithoutRef<T>;

/**
 * Grade fluida padronizada para listagens de `PersonCard` na plataforma.
 */
export function PersonGrid<T extends ElementType = 'div'>({
  as,
  className,
  ...props
}: PersonGridProps<T>) {
  const Component = as ?? 'div';
  return <Component className={cn(PERSON_GRID_CLASS, className)} {...props} />;
}
