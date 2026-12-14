import { Router } from 'express';
import { getStudent, getStudents } from './students.controller.js';

export const studentsRouter = Router();

studentsRouter.get('/', getStudents);
studentsRouter.get('/:id', getStudent);
