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
