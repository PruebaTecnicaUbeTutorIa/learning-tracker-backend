import { Router } from 'express';
import { getRecommendations } from './recommendations.controller.js';

export const recommendationsRouter = Router();

recommendationsRouter.get('/:id/recommendations', getRecommendations);
