import { z } from 'zod';

export const assessmentParamsSchema = z.object({ id: z.uuid() });
