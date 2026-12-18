import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/app-error.js';
import { sendData } from '../../utils/api-response.js';
import { findStudent, listStudents } from './students.service.js';
import { studentListQuerySchema, studentParamsSchema } from './students.validator.js';

export async function getStudents(request: Request, response: Response, next: NextFunction) {
  const parsedQuery = studentListQuerySchema.safeParse(request.query);
  if (!parsedQuery.success) {
    next(
      new AppError(400, 'VALIDATION_ERROR', 'Invalid student query', parsedQuery.error.flatten()),
    );
    return;
  }

  try {
    sendData(response, await listStudents(parsedQuery.data.search));
  } catch (error) {
    next(error);
  }
}

export async function getStudent(request: Request, response: Response, next: NextFunction) {
  const parsedParams = studentParamsSchema.safeParse(request.params);
  if (!parsedParams.success) {
    next(new AppError(400, 'VALIDATION_ERROR', 'Invalid student id', parsedParams.error.flatten()));
    return;
  }

  try {
    const student = await findStudent(parsedParams.data.id);
    if (!student) {
      throw new AppError(404, 'NOT_FOUND', 'Student not found');
    }
    sendData(response, student);
  } catch (error) {
    next(error);
  }
}
