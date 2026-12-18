import { z } from 'zod';
import { datasetSpecSchema } from '@/entities/dataset/spec-schema';

// O tipo `dataset` ainda não está no OpenAPI gerado da MarIA: o bloco é
// validado aqui (ADR 0015).

export const datasetBlockSchema = z.object({
  type: z.literal('dataset'),
  title: z.string(),
  source: z.string().optional(),
  spec: datasetSpecSchema,
  columns: z.array(
    z.object({ key: z.string(), label: z.string(), type: z.string() }),
  ),
  rows: z.array(z.record(z.string(), z.unknown())),
  total_rows: z.number().int().nonnegative(),
  notices: z.array(z.string()).default([]),
});

export type DatasetBlock = z.infer<typeof datasetBlockSchema>;
