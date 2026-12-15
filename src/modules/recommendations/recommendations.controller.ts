import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/app-error.js';
import { sendData } from '../../utils/api-response.js';
import { getStudentRecommendations } from './recommendations.service.js';
import { recommendationsParamsSchema } from './recommendations.validator.js';

export async function getRecommendations(request: Request, response: Response, next: NextFunction) {
  const parsedParams = recommendationsParamsSchema.safeParse(request.params);
  if (!parsedParams.success) {
    next(new AppError(400, 'VALIDATION_ERROR', 'Invalid student id', parsedParams.error.flatten()));
    return;
  }

  try {
    const recommendations = await getStudentRecommendations(parsedParams.data.id);
    if (!recommendations) {
      throw new AppError(404, 'NOT_FOUND', 'Student not found');
    }
    sendData(response, recommendations);
  } catch (error) {
    next(error);
  }
}
