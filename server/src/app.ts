import express from 'express';
import cors from 'cors';
import { searchQuestionsRouter } from './routes/searchQuestions';
import { searchFollowupRouter } from './routes/searchFollowup';

export function createApp() {
  const app = express();

  app.use(cors({
    origin: process.env.CORS_ALLOWED_ORIGIN ?? 'http://localhost:3000',
  }));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/search-questions', searchQuestionsRouter);
  app.use('/search-followup', searchFollowupRouter);

  // Global error handler
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
