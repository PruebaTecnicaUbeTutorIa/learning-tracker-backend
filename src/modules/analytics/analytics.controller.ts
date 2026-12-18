import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/app-error.js';
import { sendData } from '../../utils/api-response.js';
import { getAnalyticsSummary } from './analytics.service.js';
import { analyticsQuerySchema } from './analytics.validator.js';

export async function getSummary(request: Request, response: Response, next: NextFunction) {
  const parsedQuery = analyticsQuerySchema.safeParse(request.query);
  if (!parsedQuery.success) {
    next(
      new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid analytics filters',
        parsedQuery.error.flatten(),
      ),
    );
    return;
  }

  try {
    const summary = await getAnalyticsSummary(parsedQuery.data);
    if (!summary) {
      throw new AppError(404, 'NOT_FOUND', 'Topic not found');
    }
    sendData(response, summary);
  } catch (error) {
    next(error);
  }
}
