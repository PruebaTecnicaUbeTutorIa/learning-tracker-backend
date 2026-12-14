import { Router } from 'express';
import { getAssessment, getAssessments } from './assessments.controller.js';

export const assessmentsRouter = Router();

assessmentsRouter.get('/', getAssessments);
assessmentsRouter.get('/:id', getAssessment);
