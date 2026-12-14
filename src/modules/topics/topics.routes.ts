import { Router } from 'express';
import { sendData } from '../../utils/api-response.js';
import { listTopics } from './topics.service.js';

export const topicsRouter = Router();

topicsRouter.get('/', async (_request, response, next) => {
  try {
    sendData(response, await listTopics());
  } catch (error) {
    next(error);
  }
});
