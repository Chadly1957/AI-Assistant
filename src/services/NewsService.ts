export type NewsCategory =
  | 'general'
  | 'technology'
  | 'sports'
  | 'business'
  | 'health'
  | 'entertainment'
  | 'science';

export interface NewsArticle {
  title: string;
  source: string;
  description: string | null;
}

const NEWSAPI_KEY = process.env.EXPO_PUBLIC_NEWS_API_KEY;
const MAX_ARTICLES = 5;

// Fallback headlines used when no API key is configured.
const PLACEHOLDER_HEADLINES: NewsArticle[] = [
  {
    title: 'Set up your News API key to get real headlines',
    source: 'Aria',
    description: 'Add EXPO_PUBLIC_NEWS_API_KEY to your .env file to enable live news.',
  },
];

export async function fetchTopHeadlines(
  category: NewsCategory = 'general',
): Promise<NewsArticle[]> {
  if (!NEWSAPI_KEY) {
    return PLACEHOLDER_HEADLINES;
  }

  const url =
    `https://newsapi.org/v2/top-headlines` +
    `?country=us&category=${category}&pageSize=${MAX_ARTICLES}&apiKey=${NEWSAPI_KEY}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`News API request failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    status: string;
    articles: Array<{
      title?: string;
      source?: { name?: string };
      description?: string;
    }>;
  };

  if (data.status !== 'ok' || !Array.isArray(data.articles)) {
    throw new Error('Unexpected response format from News API');
  }

  return data.articles
    .filter((a) => a.title && !a.title.includes('[Removed]'))
    .slice(0, MAX_ARTICLES)
    .map((a) => ({
      title: a.title ?? '',
      source: a.source?.name ?? 'Unknown',
      description: a.description ?? null,
    }));
}

/**
 * Format articles as a natural spoken string for Aria to read aloud.
 */
export function formatHeadlinesForSpeech(articles: NewsArticle[]): string {
  if (articles.length === 0) return 'I could not find any headlines right now.';

  const lines = articles.map((a, i) => {
    const prefix = i === 0 ? 'First' : i === articles.length - 1 ? 'And finally' : `Next`;
    return `${prefix}: ${a.title}, from ${a.source}.`;
  });

  return `Here are the top headlines. ${lines.join(' ')}`;
}
