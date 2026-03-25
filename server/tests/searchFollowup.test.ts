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
    // When a summary is provided, the query should include both topic and summary context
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
