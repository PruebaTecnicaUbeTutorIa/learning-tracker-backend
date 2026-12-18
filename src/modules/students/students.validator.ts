import { z } from 'zod';

export const studentParamsSchema = z.object({ id: z.uuid() });

export const studentListQuerySchema = z.object({ search: z.string().trim().optional() });
