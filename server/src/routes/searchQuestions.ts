import { Router, Request, Response, NextFunction } from 'express';
import { searchWeb, FirecrawlResult } from '../lib/firecrawl';

export const searchQuestionsRouter = Router();

interface SearchQuestionsBody {
  interview_type?: string;
  company?: string;
  role?: string;
  difficulty?: string;
}

searchQuestionsRouter.post(
  '/',
  async (req: Request<Record<string, never>, unknown, SearchQuestionsBody>, res: Response, next: NextFunction) => {
    try {
      const { interview_type, company = '', role = '', difficulty = 'hardest' } = req.body;

      if (!interview_type) {
        res.status(400).json({ error: 'interview_type is required' });
        return;
      }

      const queries = [
        `${difficulty} ${company} ${role} interview questions site:glassdoor.com`,
        `unexpected ${company} ${role} interview questions site:reddit.com`,
        `tricky ${role} interview questions ${company} site:teamblind.com`,
      ];

      // Run all three searches — collect results, swallow individual failures
      const settled = await Promise.allSettled(
        queries.map((q) => searchWeb(q, 3))
      );

      const allResults: FirecrawlResult[] = [];
      for (const result of settled) {
        if (result.status === 'fulfilled') {
          allResults.push(...result.value);
        }
      }

      const questions = formatForAgent(allResults);

      res.json({
        questions,
        total_sources: allResults.length,
        interview_type,
      });
    } catch (err) {
      next(err);
    }
  }
);

function formatForAgent(results: FirecrawlResult[]): string {
  return results
    .slice(0, 6)
    .map((r) => `Source: ${r.title}\nURL: ${r.url}\n\n${r.markdown}`)
    .join('\n\n---\n\n')
    .slice(0, 5000);
}
