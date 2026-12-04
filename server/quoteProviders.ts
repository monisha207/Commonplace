import type { FieldMappingEntry, NewQuoteInput } from './db.ts';

export type QuoteProviderId = 'dummyjson' | 'quoteshub' | 'zenquotes';
export type RequestedSource = 'auto' | QuoteProviderId;

interface ProviderFetchResult {
  normalized: NewQuoteInput;
  fallbackUsed: boolean;
}

const REQUEST_TIMEOUT_MS = 6500;

async function fetchJsonWithTimeout(url: string): Promise<{ data: unknown; status: number; latencyMs: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const startedAt = performance.now();

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CommonplaceQuoteArchive/1.0',
      },
      signal: controller.signal,
    });

    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    if (!response.ok) {
      throw new Error(`Upstream HTTP ${response.status} from ${url}`);
    }

    const data: unknown = await response.json();
    return { data, status: response.status, latencyMs };
  } finally {
    clearTimeout(timer);
  }
}

function cleanText(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/\s+/g, ' ').trim();
}

function cleanTags(rawTags: unknown): string[] {
  if (!Array.isArray(rawTags)) {
    return [];
  }
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const item of rawTags) {
    if (typeof item !== 'string') continue;
    const tag = item.trim().toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    normalized.push(tag);
    if (normalized.length >= 4) break;
  }
  return normalized;
}

async function fetchFromDummyJson(): Promise<NewQuoteInput> {
  const endpointUrl = 'https://dummyjson.com/quotes/random';
  const { data, status, latencyMs } = await fetchJsonWithTimeout(endpointUrl);

  if (!data || typeof data !== 'object') {
    throw new Error('DummyJSON returned an unexpected non-object payload.');
  }

  const payload = data as Record<string, unknown>;
  const quote = cleanText(payload.quote);
  const author = cleanText(payload.author) || 'Unknown';
  const externalId = payload.id !== undefined && payload.id !== null ? String(payload.id) : null;

  if (!quote) {
    throw new Error('DummyJSON payload is missing a valid quote string.');
  }

  const fieldMapping: FieldMappingEntry[] = [
    { targetField: 'quote', sourcePath: '$.quote', transform: 'Trim & collapse whitespace' },
    { targetField: 'author', sourcePath: '$.author', transform: 'Trim string, fallback "Unknown"' },
    { targetField: 'externalId', sourcePath: '$.id', transform: 'Cast integer ID to string' },
  ];

  return {
    quote,
    author,
    source: 'dummyjson',
    endpointUrl,
    externalId,
    tags: [],
    rawPayload: data,
    fieldMapping,
    latencyMs,
    httpStatus: status,
  };
}

async function fetchFromQuotesHub(): Promise<NewQuoteInput> {
  const endpointUrl = 'https://thequoteshub.com/api/random-quote';
  const { data, status, latencyMs } = await fetchJsonWithTimeout(endpointUrl);

  if (!data || typeof data !== 'object') {
    throw new Error('QuotesHub returned an unexpected non-object payload.');
  }

  const payload = data as Record<string, unknown>;
  const quote = cleanText(payload.text);
  const author = cleanText(payload.author) || 'Unknown';
  const externalId = payload.id !== undefined && payload.id !== null ? String(payload.id) : null;
  const tags = cleanTags(payload.tags);

  if (!quote) {
    throw new Error('QuotesHub payload is missing a valid text string.');
  }

  const fieldMapping: FieldMappingEntry[] = [
    { targetField: 'quote', sourcePath: '$.text', transform: 'Map "text" key to canonical quote' },
    { targetField: 'author', sourcePath: '$.author', transform: 'Trim author attribution' },
    { targetField: 'tags', sourcePath: '$.tags[]', transform: 'Deduplicate & cap at 4 topics' },
    { targetField: 'externalId', sourcePath: '$.id', transform: 'Cast numeric ID to string' },
  ];

  return {
    quote,
    author,
    source: 'quoteshub',
    endpointUrl,
    externalId,
    tags,
    rawPayload: data,
    fieldMapping,
    latencyMs,
    httpStatus: status,
  };
}

async function fetchFromZenQuotes(): Promise<NewQuoteInput> {
  const endpointUrl = 'https://zenquotes.io/api/random';
  const { data, status, latencyMs } = await fetchJsonWithTimeout(endpointUrl);

  if (!Array.isArray(data) || data.length === 0 || typeof data[0] !== 'object' || data[0] === null) {
    throw new Error('ZenQuotes returned an unexpected payload format.');
  }

  const firstItem = data[0] as Record<string, unknown>;
  const quote = cleanText(firstItem.q);
  const author = cleanText(firstItem.a) || 'Unknown';

  if (!quote || quote.toLowerCase().includes('too many requests')) {
    throw new Error('ZenQuotes rate limit reached; try another provider or retry shortly.');
  }

  const fieldMapping: FieldMappingEntry[] = [
    { targetField: 'quote', sourcePath: '$[0].q', transform: 'Unwrap array[0] & map shorthand "q"' },
    { targetField: 'author', sourcePath: '$[0].a', transform: 'Unwrap array[0] & map shorthand "a"' },
  ];

  return {
    quote,
    author,
    source: 'zenquotes',
    endpointUrl,
    externalId: null,
    tags: [],
    rawPayload: data,
    fieldMapping,
    latencyMs,
    httpStatus: status,
  };
}

const PROVIDERS: Record<QuoteProviderId, () => Promise<NewQuoteInput>> = {
  dummyjson: fetchFromDummyJson,
  quoteshub: fetchFromQuotesHub,
  zenquotes: fetchFromZenQuotes,
};

let roundRobinIndex = 0;
const AUTO_ROTATION: QuoteProviderId[] = ['dummyjson', 'quoteshub', 'zenquotes'];

export async function fetchExternalQuote(requestedSource: RequestedSource = 'auto'): Promise<ProviderFetchResult> {
  let orderedProviders: QuoteProviderId[];

  if (requestedSource === 'auto') {
    const startIdx = roundRobinIndex % 2; // Primarily rotate between DummyJSON and QuotesHub to respect ZenQuotes strict rate limit
    roundRobinIndex += 1;
    const primary = AUTO_ROTATION[startIdx];
    const secondary = AUTO_ROTATION[(startIdx + 1) % 2];
    orderedProviders = [primary, secondary, 'zenquotes'];
  } else {
    const fallbacks = AUTO_ROTATION.filter((p) => p !== requestedSource);
    orderedProviders = [requestedSource, ...fallbacks];
  }

  const errors: string[] = [];

  for (let i = 0; i < orderedProviders.length; i += 1) {
    const providerId = orderedProviders[i];
    try {
      const normalized = await PROVIDERS[providerId]();
      return {
        normalized,
        fallbackUsed: requestedSource !== 'auto' && providerId !== requestedSource,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${providerId}: ${message}`);
    }
  }

  throw new Error(`Unable to fetch a quote from external APIs (${errors.join(' | ')})`);
}
