import { z } from 'zod';

export const recommendationsParamsSchema = z.object({ id: z.uuid() });
