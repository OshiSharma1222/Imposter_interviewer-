import { Router, Request, Response, NextFunction } from 'express';
import { searchWeb } from '../lib/firecrawl';

export const searchFollowupRouter = Router();

interface SearchFollowupBody {
  topic?: string;
  user_answer_summary?: string;
}

searchFollowupRouter.post(
  '/',
  async (req: Request<Record<string, never>, unknown, SearchFollowupBody>, res: Response, next: NextFunction) => {
    try {
      const { topic, user_answer_summary = '' } = req.body;

      if (!topic) {
        res.status(400).json({ error: 'topic is required' });
        return;
      }

      // When a summary is provided, search for model answers that contrast with it
      const query = user_answer_summary
        ? `best answer "${topic}" interview question contrast "${user_answer_summary}"`
        : `model answer ${topic} interview`;

      const results = await searchWeb(query, 3);

      if (results.length === 0) {
        res.json({ model_answers: 'No additional context found.' });
        return;
      }

      const model_answers = results
        .map((r) => r.markdown || r.description)
        .join('\n\n---\n\n')
        .slice(0, 3000);

      res.json({ model_answers });
    } catch (err) {
      next(err);
    }
  }
);
