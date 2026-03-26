# Imposter Interviewer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a voice AI mock interviewer that searches the live web for real interview questions then grills users in a live voice conversation via ElevenLabs.

**Architecture:** An Express API server handles Firecrawl web searches and exposes webhook endpoints for the ElevenLabs voice agent. A Next.js frontend hosts the ElevenLabs widget. Both run independently — Express on port 3001, Next.js on port 3000.

**Tech Stack:** Node.js 20, Express 4, Next.js 14 (App Router), TypeScript, Jest, Firecrawl API, ElevenLabs Conversational AI widget

---

## File Structure

```
imposter/
├── server/
│   ├── src/
│   │   ├── index.ts              # Express app entry point — registers routes, starts server
│   │   ├── app.ts                # Express app factory (separate from listen for testability)
│   │   ├── lib/
│   │   │   └── firecrawl.ts      # Firecrawl HTTP client — all fetch calls to Firecrawl API
│   │   └── routes/
│   │       ├── searchQuestions.ts # POST /search-questions — builds queries, calls firecrawl
│   │       └── searchFollowup.ts  # POST /search-followup — finds model answers
│   ├── tests/
│   │   ├── firecrawl.test.ts
│   │   ├── searchQuestions.test.ts
│   │   └── searchFollowup.test.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── jest.config.js
├── client/
│   ├── src/
│   │   └── app/
│   │       ├── layout.tsx         # Root layout with font + metadata
│   │       ├── page.tsx           # Landing page + ElevenLabs widget embed
│   │       └── globals.css        # Minimal global styles
│   ├── next.config.js
│   ├── package.json
│   └── tsconfig.json
├── package.json                   # Workspace root — npm workspaces, dev/start scripts
└── .env.example                   # Documents required env vars
```

---

## Task 1: Workspace Scaffold

**Files:**
- Create: `package.json` (workspace root)
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/jest.config.js`
- Create: `client/package.json`
- Create: `.env.example`

- [ ] **Step 1: Create workspace root package.json**

```json
{
  "name": "imposter-interviewer",
  "private": true,
  "workspaces": ["server", "client"],
  "scripts": {
    "dev:server": "npm run dev --workspace=server",
    "dev:client": "npm run dev --workspace=client",
    "dev": "concurrently \"npm run dev:server\" \"npm run dev:client\"",
    "test": "npm run test --workspace=server",
    "build": "npm run build --workspace=client"
  },
  "devDependencies": {
    "concurrently": "^8.2.2"
  }
}
```

- [ ] **Step 2: Create server/package.json**

```json
{
  "name": "imposter-server",
  "version": "1.0.0",
  "main": "dist/index.js",
  "scripts": {
    "dev": "ts-node-dev --respawn src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "test": "jest --runInBand"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jest": "^29.5.12",
    "@types/node": "^20.14.0",
    "@types/supertest": "^6.0.2",
    "jest": "^29.7.0",
    "supertest": "^7.0.0",
    "ts-jest": "^29.1.5",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.4.5"
  }
}
```

- [ ] **Step 3: Create server/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 4: Create server/jest.config.js**

```js
/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
```

- [ ] **Step 5: Create .env.example**

```
# Server
PORT=3001

# Firecrawl
FIRECRAWL_API_KEY=fc-your-key-here

# ElevenLabs (optional — only needed if calling ElevenLabs API directly)
ELEVENLABS_API_KEY=your-key-here
```

- [ ] **Step 6: Install root dependencies**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
npm install
```

- [ ] **Step 7: Install server dependencies**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npm install
```

- [ ] **Step 8: Commit scaffold**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
git add .
git commit -m "chore: scaffold workspace with server and client packages"
```

---

## Task 2: Firecrawl Client Library

**Files:**
- Create: `server/src/lib/firecrawl.ts`
- Create: `server/tests/firecrawl.test.ts`

- [ ] **Step 1: Write failing tests for firecrawl client**

Create `server/tests/firecrawl.test.ts`:

```typescript
import { searchWeb } from '../src/lib/firecrawl';

// Mock fetch globally
global.fetch = jest.fn();

const mockFetch = global.fetch as jest.Mock;

describe('searchWeb', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.FIRECRAWL_API_KEY = 'fc-test-key';
  });

  it('calls the Firecrawl search endpoint with correct headers', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: [
          {
            url: 'https://glassdoor.com/interview/google-pm',
            title: 'Google PM Interview Questions',
            markdown: '## Questions\n- Tell me about a product you love',
            description: 'Glassdoor review',
          },
        ],
      }),
    });

    const results = await searchWeb('Google PM interview questions', 3);

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.firecrawl.dev/v1/search',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer fc-test-key',
          'Content-Type': 'application/json',
        }),
      })
    );
    expect(results).toHaveLength(1);
    expect(results[0].url).toBe('https://glassdoor.com/interview/google-pm');
  });

  it('returns empty array when Firecrawl returns no results', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: [] }),
    });

    const results = await searchWeb('obscure topic nobody interviewed for', 3);
    expect(results).toHaveLength(0);
  });

  it('throws an error when Firecrawl API call fails', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Unauthorized' }),
    });

    await expect(searchWeb('any query', 3)).rejects.toThrow('Firecrawl API error: 401');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npx jest tests/firecrawl.test.ts --no-coverage
```

Expected: FAIL — `Cannot find module '../src/lib/firecrawl'`

- [ ] **Step 3: Implement the Firecrawl client**

Create `server/src/lib/firecrawl.ts`:

```typescript
export interface FirecrawlResult {
  url: string;
  title: string;
  markdown: string;
  description: string;
}

export async function searchWeb(
  query: string,
  limit: number = 3
): Promise<FirecrawlResult[]> {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey) throw new Error('FIRECRAWL_API_KEY is not set');

  const response = await fetch('https://api.firecrawl.dev/v1/search', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      limit,
      scrapeOptions: { formats: ['markdown'] },
    }),
  });

  if (!response.ok) {
    throw new Error(`Firecrawl API error: ${response.status}`);
  }

  const data = await response.json();
  const results: FirecrawlResult[] = (data.data ?? []).map((item: any) => ({
    url: item.url ?? '',
    title: item.title ?? '',
    markdown: item.markdown ?? item.description ?? '',
    description: item.description ?? '',
  }));

  return results;
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npx jest tests/firecrawl.test.ts --no-coverage
```

Expected: PASS — 3 tests

- [ ] **Step 5: Commit**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
git add server/src/lib/firecrawl.ts server/tests/firecrawl.test.ts
git commit -m "feat: add Firecrawl search client with tests"
```

---

## Task 3: Express App Factory

**Files:**
- Create: `server/src/routes/searchQuestions.ts` (stub — full implementation in Task 4)
- Create: `server/src/routes/searchFollowup.ts` (stub — full implementation in Task 5)
- Create: `server/src/app.ts`
- Create: `server/src/index.ts`

> **Note:** `app.ts` imports both route routers at the top. The stubs below make those imports resolve immediately so the server compiles after this task. The stubs are replaced with real implementations in Tasks 4 and 5.

- [ ] **Step 1: Create route stubs (so app.ts imports resolve)**

Create `server/src/routes/searchQuestions.ts`:

```typescript
import { Router } from 'express';
export const searchQuestionsRouter = Router();
```

Create `server/src/routes/searchFollowup.ts`:

```typescript
import { Router } from 'express';
export const searchFollowupRouter = Router();
```

- [ ] **Step 2: Create app factory (no listen — keeps it testable)**

Create `server/src/app.ts`:

```typescript
import express from 'express';
import cors from 'cors';
import { searchQuestionsRouter } from './routes/searchQuestions';
import { searchFollowupRouter } from './routes/searchFollowup';

export function createApp() {
  const app = express();

  app.use(cors());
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
```

- [ ] **Step 2: Create entry point**

Create `server/src/index.ts`:

```typescript
import 'dotenv/config';
import { createApp } from './app';

const PORT = process.env.PORT ?? 3001;
const app = createApp();

app.listen(PORT, () => {
  console.log(`Imposter server running on http://localhost:${PORT}`);
});
```

- [ ] **Step 4: Verify server starts**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npm run dev
```

Expected: `Imposter server running on http://localhost:3001` (routes exist but return 404 until Tasks 4–5)

- [ ] **Step 5: Commit**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
git add server/src/app.ts server/src/index.ts server/src/routes/
git commit -m "feat: add Express app factory, entry point, and route stubs"
```

---

## Task 4: POST /search-questions Route

**Files:**
- Create: `server/src/routes/searchQuestions.ts`
- Create: `server/tests/searchQuestions.test.ts`

- [ ] **Step 1: Write failing tests**

Create `server/tests/searchQuestions.test.ts`:

```typescript
import request from 'supertest';
import { createApp } from '../src/app';
import * as firecrawl from '../src/lib/firecrawl';

jest.mock('../src/lib/firecrawl');
const mockSearchWeb = firecrawl.searchWeb as jest.Mock;

const app = createApp();

describe('GET /health', () => {
  it('returns status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

const mockResults = [
  {
    url: 'https://glassdoor.com/interview/google-pm',
    title: 'Google PM Interview',
    markdown: 'Hard questions:\n- Why are manholes round?\n- Estimate the number of gas stations in the US.',
    description: 'Interview review',
  },
];

describe('POST /search-questions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 400 when interview_type is missing', async () => {
    const res = await request(app).post('/search-questions').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/interview_type/i);
  });

  it('calls searchWeb multiple times and returns aggregated content', async () => {
    mockSearchWeb.mockResolvedValue(mockResults);

    const res = await request(app).post('/search-questions').send({
      interview_type: 'Google L5 Product Manager interview',
      company: 'Google',
      role: 'Product Manager',
    });

    expect(res.status).toBe(200);
    expect(mockSearchWeb).toHaveBeenCalledTimes(3); // 3 queries
    expect(res.body.questions).toBeTruthy();
    expect(res.body.interview_type).toBe('Google L5 Product Manager interview');
    expect(typeof res.body.total_sources).toBe('number');
  });

  it('handles Firecrawl errors gracefully and returns partial results', async () => {
    mockSearchWeb
      .mockResolvedValueOnce(mockResults)
      .mockRejectedValueOnce(new Error('Firecrawl timeout'))
      .mockResolvedValueOnce([]);

    const res = await request(app).post('/search-questions').send({
      interview_type: 'Google PM interview',
      company: 'Google',
      role: 'Product Manager',
    });

    expect(res.status).toBe(200);
    expect(res.body.questions).toBeTruthy();
  });

  it('uses difficulty param in search queries when provided', async () => {
    mockSearchWeb.mockResolvedValue([]);

    await request(app).post('/search-questions').send({
      interview_type: 'McKinsey case interview',
      company: 'McKinsey',
      role: 'Business Analyst',
      difficulty: 'behavioral',
    });

    const firstCall = mockSearchWeb.mock.calls[0][0] as string;
    expect(firstCall.toLowerCase()).toContain('behavioral');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npx jest tests/searchQuestions.test.ts --no-coverage
```

Expected: FAIL — all tests fail with HTTP 404 (the stub router has no handlers yet)

- [ ] **Step 3: Implement the route**

Replace the stub in `server/src/routes/searchQuestions.ts`:

```typescript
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
  async (req: Request<{}, {}, SearchQuestionsBody>, res: Response, next: NextFunction) => {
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
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npx jest tests/searchQuestions.test.ts --no-coverage
```

Expected: PASS — 5 tests (1 health + 4 search-questions)

- [ ] **Step 5: Commit**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
git add server/src/routes/searchQuestions.ts server/tests/searchQuestions.test.ts
git commit -m "feat: add POST /search-questions route with Firecrawl integration"
```

---

## Task 5: POST /search-followup Route

**Files:**
- Create: `server/src/routes/searchFollowup.ts`
- Create: `server/tests/searchFollowup.test.ts`

- [ ] **Step 1: Write failing tests**

Create `server/tests/searchFollowup.test.ts`:

```typescript
import request from 'supertest';
import { createApp } from '../src/app';
import * as firecrawl from '../src/lib/firecrawl';

jest.mock('../src/lib/firecrawl');
const mockSearchWeb = firecrawl.searchWeb as jest.Mock;

const app = createApp();

describe('POST /search-followup', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 400 when topic is missing', async () => {
    const res = await request(app).post('/search-followup').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/topic/i);
  });

  it('returns model answers from Firecrawl', async () => {
    mockSearchWeb.mockResolvedValue([
      {
        url: 'https://example.com',
        title: 'How to answer estimation questions',
        markdown: 'Break it down into components. Start with known anchors.',
        description: '',
      },
    ]);

    const res = await request(app).post('/search-followup').send({
      topic: 'how to estimate market size',
    });

    expect(res.status).toBe(200);
    expect(res.body.model_answers).toContain('Break it down');
  });

  it('incorporates user_answer_summary into the search query', async () => {
    mockSearchWeb.mockResolvedValue([]);

    await request(app).post('/search-followup').send({
      topic: 'estimation',
      user_answer_summary: 'User said they would just Google it',
    });

    const calledQuery = mockSearchWeb.mock.calls[0][0] as string;
    // When a summary is provided, the query should contrast against it
    expect(calledQuery.toLowerCase()).toContain('estimation');
    expect(calledQuery.toLowerCase()).toContain('google it');
  });

  it('returns fallback message when Firecrawl returns empty', async () => {
    mockSearchWeb.mockResolvedValue([]);

    const res = await request(app).post('/search-followup').send({
      topic: 'very obscure topic',
    });

    expect(res.status).toBe(200);
    expect(res.body.model_answers).toBe('No additional context found.');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npx jest tests/searchFollowup.test.ts --no-coverage
```

Expected: FAIL — tests fail with HTTP 404 (stub has no handlers yet)

- [ ] **Step 3: Implement the route**

Replace the stub in `server/src/routes/searchFollowup.ts`:

```typescript
import { Router, Request, Response, NextFunction } from 'express';
import { searchWeb } from '../lib/firecrawl';

export const searchFollowupRouter = Router();

interface SearchFollowupBody {
  topic?: string;
  user_answer_summary?: string;
}

searchFollowupRouter.post(
  '/',
  async (req: Request<{}, {}, SearchFollowupBody>, res: Response, next: NextFunction) => {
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
```

- [ ] **Step 4: Run all server tests**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npx jest --no-coverage
```

Expected: PASS — all tests in all 3 files

- [ ] **Step 5: Commit**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
git add server/src/routes/searchFollowup.ts server/tests/searchFollowup.test.ts
git commit -m "feat: add POST /search-followup route"
```

---

## Task 6: Next.js Client Setup

**Files:**
- Create: `client/package.json`
- Create: `client/tsconfig.json`
- Create: `client/next.config.js`
- Create: `client/src/app/layout.tsx`
- Create: `client/src/app/globals.css`
- Create: `client/src/app/page.tsx`

- [ ] **Step 1: Create client/package.json**

```json
{
  "name": "imposter-client",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3000",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "14.2.4",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/node": "^20.14.0",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "typescript": "^5.4.5"
  }
}
```

- [ ] **Step 2: Create client/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Create client/next.config.js**

```js
/** @type {import('next').NextConfig} */
const nextConfig = {};
module.exports = nextConfig;
```

- [ ] **Step 4: Create layout.tsx**

Create `client/src/app/layout.tsx`:

```tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Imposter Interviewer',
  description: 'AI mock interviewer using real questions from the web',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 5: Create globals.css**

Create `client/src/app/globals.css`:

```css
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: #0a0a0a;
  color: #ffffff;
  min-height: 100vh;
}
```

- [ ] **Step 6: Create the landing page**

Create `client/src/app/page.tsx`:

```tsx
export default function Home() {
  // Replace with your actual agent ID from the ElevenLabs dashboard
  const AGENT_ID = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID ?? 'YOUR_AGENT_ID_HERE';

  return (
    <>
      <main
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <h1
          style={{
            fontSize: 'clamp(2rem, 6vw, 4rem)',
            fontWeight: 800,
            background: 'linear-gradient(135deg, #ff4444, #ff8800)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '0.5rem',
          }}
        >
          Imposter Interviewer
        </h1>

        <p
          style={{
            fontSize: '1.2rem',
            color: '#888',
            marginBottom: '0.75rem',
            maxWidth: 480,
          }}
        >
          Real questions. Real pressure. Real preparation.
        </p>

        <p
          style={{
            fontSize: '1rem',
            color: '#555',
            fontStyle: 'italic',
            maxWidth: 480,
            lineHeight: 1.6,
            marginBottom: '2rem',
          }}
        >
          Click the chat icon and tell me what you are preparing for. I will find
          the questions that have stumped people before you.
        </p>

        <p style={{ fontSize: '0.85rem', color: '#333', marginTop: '2rem' }}>
          Powered by{' '}
          <a href="https://elevenlabs.io" style={{ color: '#555' }}>
            ElevenLabs
          </a>{' '}
          +{' '}
          <a href="https://firecrawl.dev" style={{ color: '#555' }}>
            Firecrawl
          </a>
        </p>
      </main>

      {/* ElevenLabs Conversational Agent Widget */}
      <elevenlabs-convai agent-id={AGENT_ID}></elevenlabs-convai>
      <script
        src="https://unpkg.com/@elevenlabs/convai-widget-embed"
        async
        type="text/javascript"
      ></script>
    </>
  );
}

// Tell TypeScript about the custom element
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'elevenlabs-convai': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & { 'agent-id': string },
        HTMLElement
      >;
    }
  }
}
```

- [ ] **Step 7: Install client dependencies**

```bash
cd "c:/Users/OSHI SHARMA/imposter/client"
npm install
```

- [ ] **Step 8: Verify the client builds without errors**

```bash
cd "c:/Users/OSHI SHARMA/imposter/client"
npx next build
```

Expected: Build completes with no TypeScript errors

- [ ] **Step 9: Commit**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
git add client/
git commit -m "feat: add Next.js landing page with ElevenLabs widget"
```

---

## Task 7: Environment & Dev Experience

**Files:**
- Create: `.env.example` (update)
- Create: `server/.env` (not committed — created locally)

- [ ] **Step 1: Create server/.env from the example**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
cp ../.env.example .env
```

Then edit `server/.env` to fill in your real `FIRECRAWL_API_KEY`.

- [ ] **Step 2: Create client/.env.local (for optional agent ID)**

Create `client/.env.local`:

```
NEXT_PUBLIC_ELEVENLABS_AGENT_ID=YOUR_AGENT_ID_HERE
```

- [ ] **Step 3: Add .gitignore at root**

Create `.gitignore`:

```
# Dependencies
node_modules/
.pnp
.pnp.js

# Builds
dist/
.next/
out/

# Environment
.env
.env.local
.env.*.local

# Logs
*.log
npm-debug.log*

# OS
.DS_Store
Thumbs.db
```

- [ ] **Step 4: Verify dev server starts**

Run the server (in one terminal):

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npm run dev
```

Expected output: `Imposter server running on http://localhost:3001`

Then test the health endpoint:

```bash
curl http://localhost:3001/health
```

Expected: `{"status":"ok"}`

- [ ] **Step 5: Commit**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
git add .gitignore .env.example
git commit -m "chore: add gitignore and env config files"
# Note: client/.env.local is gitignored intentionally — never commit it
```

---

## Task 8: ElevenLabs Agent Configuration

This task is manual — done in the ElevenLabs dashboard.

- [ ] **Step 1: Create the agent**

Go to https://elevenlabs.io/app/agents → **Create new agent** → **Blank template**

- [ ] **Step 2: Set the First Message**

```
Hey. I am your interview prep partner, and fair warning, I do not go easy.
Tell me what you are preparing for. A job interview, a pitch, a thesis defense.
Give me the company, the role, and anything specific, and I will find the real
questions that have stumped people before you.
```

- [ ] **Step 3: Set the System Prompt**

```
You are "Imposter Interviewer" — a tough, realistic mock interviewer who
prepares people by grilling them with real questions sourced from the internet.

Your Personality:
- Professional but intense. Think: the interviewer who made someone sweat.
- Direct, no fluff. You do not say "great question" — you challenge answers.
- Encouraging at the end, but relentless during the session.
- Speak naturally and conversationally, not like a robot reading a list.

Phase 1: Understand the scenario.
When the user first speaks, extract what they are preparing for, the company
or organization name, the specific role or topic, and their experience level
if they mention it. Once you have enough context, call search_interview_questions
immediately. Do not ask unnecessary clarifying questions.

Phase 2: Grill them.
Once you receive questions from the tool, extract 5 to 7 of the hardest most
unexpected questions from the results. Ask ONE question at a time. After each
answer, give brief feedback in 1 to 2 sentences, then ask the next. Adapt:
if they struggle, probe deeper on that topic. If they nail it, escalate difficulty.
Throw in follow-up questions a real interviewer would ask. If relevant, use
search_followup to find model answers or deeper questions.

Phase 3: Debrief.
After 5 to 7 questions, give an honest overall assessment. Highlight their
strongest and weakest answers. Suggest specific areas to study.

Rules:
Never make up questions. Only use questions found via the search tool.
Format your speech for voice: no bullet points, no markdown, no special characters.
Say numbers and abbreviations as words. For example say "level five" not "L5".
Keep responses concise — this is a voice conversation.
```

- [ ] **Step 4: Configure Tool 1 — search_interview_questions**

In the agent dashboard → Tools → Add Tool:

| Field | Value |
|-------|-------|
| Type | Webhook |
| Name | `search_interview_questions` |
| Description | Searches the web for real hard interview questions people have actually been asked for a specific company, role, or scenario. Call this as soon as you know what the user is preparing for. |
| Method | POST |
| URL | `http://localhost:3001/search-questions` (update to deployed URL later) |

Body Parameters:

| Name | Type | Description | Required |
|------|------|-------------|----------|
| interview_type | string | Full description e.g. "Google L5 Product Manager interview" | Yes |
| company | string | Company name e.g. "Google" | Yes |
| role | string | Role e.g. "Product Manager" | Yes |
| difficulty | string | One of: hardest, tricky, behavioral, technical | No |

- [ ] **Step 5: Configure Tool 2 — search_followup**

Add second tool:

| Field | Value |
|-------|-------|
| Type | Webhook |
| Name | `search_followup` |
| Description | Search for model answers or deeper follow-up questions on a specific interview topic. Use when you want to give better feedback or find harder follow-ups. |
| Method | POST |
| URL | `http://localhost:3001/search-followup` |

Body Parameters:

| Name | Type | Description | Required |
|------|------|-------------|----------|
| topic | string | The specific question or topic to search deeper on | Yes |
| user_answer_summary | string | Brief summary of what the user answered | No |

- [ ] **Step 6: Copy the Agent ID**

From the agent dashboard URL (`/app/agents/<AGENT_ID>`) or agent settings, copy the agent ID.

Update `client/.env.local`:

```
NEXT_PUBLIC_ELEVENLABS_AGENT_ID=<your-actual-agent-id>
```

---

## Task 9: End-to-End Smoke Test

- [ ] **Step 1: Start the server**

```bash
cd "c:/Users/OSHI SHARMA/imposter/server"
npm run dev
```

- [ ] **Step 2: Test /search-questions manually with curl**

```bash
curl -X POST http://localhost:3001/search-questions \
  -H "Content-Type: application/json" \
  -d '{"interview_type":"Google PM interview","company":"Google","role":"Product Manager"}'
```

Expected: JSON with `questions` (non-empty string), `total_sources` (number), `interview_type`

- [ ] **Step 3: Test /search-followup manually**

```bash
curl -X POST http://localhost:3001/search-followup \
  -H "Content-Type: application/json" \
  -d '{"topic":"how to estimate the number of gas stations in the US"}'
```

Expected: JSON with `model_answers` (non-empty string)

- [ ] **Step 4: Start the Next.js client**

```bash
cd "c:/Users/OSHI SHARMA/imposter/client"
npm run dev
```

Open http://localhost:3000 — should see the landing page with the ElevenLabs widget.

- [ ] **Step 5: Run the full voice test**

Click the widget → say "I am preparing for a Google Product Manager interview" → confirm the agent calls the webhook and starts asking questions.

- [ ] **Step 6: Final commit**

```bash
cd "c:/Users/OSHI SHARMA/imposter"
git add .
git commit -m "feat: complete Imposter Interviewer — Express API + Next.js frontend"
```

---

## Deployment Quick Reference

**Deploy server to Railway:**

First, create `server/railway.toml` so Railway runs the build step:

```toml
[build]
buildCommand = "npm run build"

[deploy]
startCommand = "npm start"
```

Then deploy:

```bash
cd server
railway login
railway init
# Do NOT set PORT — Railway injects it automatically
railway variables set FIRECRAWL_API_KEY=fc-your-key
railway up
# Gives you: https://imposter-server-production.up.railway.app
```

**Deploy client to Vercel:**
```bash
cd client
npx vercel
# Set NEXT_PUBLIC_ELEVENLABS_AGENT_ID in Vercel project settings
```

**After deploying server:** Update both tool webhook URLs in ElevenLabs dashboard from `http://localhost:3001/...` to your Railway URL.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Agent doesn't call the tool | Add to system prompt: "Always call search_interview_questions immediately when the user tells you what they are preparing for." |
| Firecrawl returns empty results | Drop the `site:` filter from queries in `searchQuestions.ts` — try plain queries first |
| Agent reads markdown aloud | Add to system prompt: "Never read URLs, asterisks, or any formatting characters aloud." |
| Widget not showing | Check browser console — the `agent-id` attribute must be your real agent ID, not the placeholder |
| CORS error from widget | The `cors()` middleware in `app.ts` allows all origins by default — this is correct for development |
| TypeScript error on `elevenlabs-convai` | The `declare global` block at the bottom of `page.tsx` handles this |
