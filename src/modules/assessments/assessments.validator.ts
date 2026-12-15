import { z } from 'zod';

export const assessmentParamsSchema = z.object({ id: z.uuid() });

export const createAssessmentBodySchema = z.object({
  studentId: z.uuid(),
  topicId: z.uuid(),
  score: z.number().int().min(0).max(100),
  type: z.enum(['DIAGNOSTIC', 'PRACTICE', 'REINFORCEMENT']),
});

export type CreateAssessmentInput = z.infer<typeof createAssessmentBodySchema>;
