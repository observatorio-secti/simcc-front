import { z } from 'zod';
import { PRODUCTION_KINDS } from '@/entities/production/model';
import {
  DATASET_GRAINS,
  DATASET_LIST_FILTERS,
  type DatasetSpec,
} from './model';

const stringList = z.array(z.string()).optional();

/** Valida uma spec que chega de fora (ex.: bloco da MarIA). */
export const datasetSpecSchema = z.object({
  grain: z.enum(DATASET_GRAINS),
  kind: z.enum(PRODUCTION_KINDS).nullish(),
  columns: z.array(z.string()).min(1),
  filters: z
    .object({
      collection: z.array(z.enum(['simcc', 'fomento'])).optional(),
      ...Object.fromEntries(
        DATASET_LIST_FILTERS.map((key) => [key, stringList]),
      ),
    })
    .optional(),
  window: z
    .object({
      year_start: z.number().int().nullish(),
      year_end: z.number().int().nullish(),
    })
    .optional(),
  sort: z.object({ key: z.string(), order: z.enum(['asc', 'desc']) }).nullish(),
}) satisfies z.ZodType<DatasetSpec>;
