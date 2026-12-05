import { Router } from 'express';

/** Router for the non-sensitive service health check. */
export const healthRouter = Router();

healthRouter.get('/', (_request, response) => {
  response.json({ status: 'ok' });
});
