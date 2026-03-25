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

  const data = await response.json() as { data?: any[] };
  const results: FirecrawlResult[] = (data.data ?? []).map((item: any) => ({
    url: item.url ?? '',
    title: item.title ?? '',
    markdown: item.markdown ?? item.description ?? '',
    description: item.description ?? '',
  }));

  return results;
}
