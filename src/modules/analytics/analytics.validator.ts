import { AssessmentType } from '../../generated/prisma/client.js';
import { z } from 'zod';

export const analyticsQuerySchema = z
  .object({
    type: z.enum(AssessmentType).optional(),
    topicId: z.uuid().optional(),
  })
  .strict();

export type AnalyticsFilters = z.infer<typeof analyticsQuerySchema>;
