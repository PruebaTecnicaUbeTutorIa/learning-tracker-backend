import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/app-error.js';
import { sendData } from '../../utils/api-response.js';
import {
  createAssessment as createAssessmentRecord,
  findAssessment,
  listAssessments,
} from './assessments.service.js';
import { assessmentParamsSchema, createAssessmentBodySchema } from './assessments.validator.js';

export async function getAssessments(_request: Request, response: Response, next: NextFunction) {
  try {
    sendData(response, await listAssessments());
  } catch (error) {
    next(error);
  }
}

export async function getAssessment(request: Request, response: Response, next: NextFunction) {
  const parsedParams = assessmentParamsSchema.safeParse(request.params);
  if (!parsedParams.success) {
    next(
      new AppError(400, 'VALIDATION_ERROR', 'Invalid assessment id', parsedParams.error.flatten()),
    );
    return;
  }

  try {
    const assessment = await findAssessment(parsedParams.data.id);
    if (!assessment) {
      throw new AppError(404, 'NOT_FOUND', 'Assessment not found');
    }
    sendData(response, assessment);
  } catch (error) {
    next(error);
  }
}

export async function createAssessment(request: Request, response: Response, next: NextFunction) {
  const parsedBody = createAssessmentBodySchema.safeParse(request.body);
  if (!parsedBody.success) {
    next(
      new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid assessment payload',
        parsedBody.error.flatten(),
      ),
    );
    return;
  }

  try {
    const assessment = await createAssessmentRecord(parsedBody.data);
    sendData(response, assessment, 201);
  } catch (error) {
    next(error);
  }
}
