import { Router } from 'express';
import { sendData } from '../utils/api-response.js';
import { analyticsRouter } from '../modules/analytics/analytics.routes.js';
import { assessmentsRouter } from '../modules/assessments/assessments.routes.js';
import { recommendationsRouter } from '../modules/recommendations/recommendations.routes.js';
import { studentsRouter } from '../modules/students/students.routes.js';
import { topicsRouter } from '../modules/topics/topics.routes.js';

export const apiRouter = Router();

apiRouter.get('/health', (_request, response) => sendData(response, { status: 'ok' }));
apiRouter.use('/students', recommendationsRouter);
apiRouter.use('/students', studentsRouter);
apiRouter.use('/topics', topicsRouter);
apiRouter.use('/assessments', assessmentsRouter);
apiRouter.use('/analytics', analyticsRouter);
