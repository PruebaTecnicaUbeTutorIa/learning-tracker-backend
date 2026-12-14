import { z } from 'zod';

export const studentParamsSchema = z.object({ id: z.uuid() });
