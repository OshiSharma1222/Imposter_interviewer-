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
