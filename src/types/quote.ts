export type QuoteProviderId = 'dummyjson' | 'quoteshub' | 'zenquotes';
export type RequestedSource = 'auto' | QuoteProviderId;

export interface FieldMappingEntry {
  targetField: string;
  sourcePath: string;
  transform: string;
}

export interface QuoteRecord {
  id: number;
  quote: string;
  author: string;
  source: string;
  endpointUrl: string;
  externalId: string | null;
  tags: string[];
  rawPayload: unknown;
  fieldMapping: FieldMappingEntry[];
  latencyMs: number;
  httpStatus: number;
  isFavorite: boolean;
  createdAt: string;
}

export interface HistoryStats {
  totalCount: number;
  favoriteCount: number;
  distinctAuthors: number;
  activeSources: number;
}

export interface HistoryResponse {
  quotes: QuoteRecord[];
  stats: HistoryStats;
}

export interface FetchQuoteResponse {
  quote: QuoteRecord;
  stats: HistoryStats;
  fallbackUsed: boolean;
  requestedSource: RequestedSource;
}

export interface QuoteColorTheme {
  name: string;
  cardBg: string;
  stageBg: string;
  border: string;
  activeBorder: string;
  accentText: string;
  buttonBg: string;
  buttonHover: string;
  softSurface: string;
  ringColor: string;
}

export const QUOTE_COLOR_THEMES: QuoteColorTheme[] = [
  {
    name: 'Rose Coral',
    cardBg: 'bg-[#FFF1F2] hover:bg-[#FFE4E6]/75',
    stageBg: 'bg-gradient-to-br from-[#FFF1F2] via-[#FFF5F5] to-[#FFE4E6]',
    border: 'border-[#FECDD3]',
    activeBorder: 'border-[#BE123C] ring-2 ring-[#BE123C]/20',
    accentText: 'text-[#BE123C]',
    buttonBg: 'bg-[#BE123C]',
    buttonHover: 'hover:bg-[#9F1239]',
    softSurface: 'bg-[#FFE4E6]',
    ringColor: 'focus-visible:outline-[#BE123C]',
  },
  {
    name: 'Azure Sky',
    cardBg: 'bg-[#F0F9FF] hover:bg-[#E0F2FE]/75',
    stageBg: 'bg-gradient-to-br from-[#F0F9FF] via-[#F5FAFF] to-[#E0F2FE]',
    border: 'border-[#BAE6FD]',
    activeBorder: 'border-[#0369A1] ring-2 ring-[#0369A1]/20',
    accentText: 'text-[#0369A1]',
    buttonBg: 'bg-[#0369A1]',
    buttonHover: 'hover:bg-[#075985]',
    softSurface: 'bg-[#E0F2FE]',
    ringColor: 'focus-visible:outline-[#0369A1]',
  },
  {
    name: 'Sunlit Amber',
    cardBg: 'bg-[#FFFBEB] hover:bg-[#FEF3C7]/75',
    stageBg: 'bg-gradient-to-br from-[#FFFBEB] via-[#FFFDF2] to-[#FEF3C7]',
    border: 'border-[#FDE68A]',
    activeBorder: 'border-[#B45309] ring-2 ring-[#B45309]/20',
    accentText: 'text-[#B45309]',
    buttonBg: 'bg-[#B45309]',
    buttonHover: 'hover:bg-[#92400E]',
    softSurface: 'bg-[#FEF3C7]',
    ringColor: 'focus-visible:outline-[#B45309]',
  },
  {
    name: 'Botanical Emerald',
    cardBg: 'bg-[#ECFDF5] hover:bg-[#D1FAE5]/75',
    stageBg: 'bg-gradient-to-br from-[#ECFDF5] via-[#F3FDF9] to-[#D1FAE5]',
    border: 'border-[#A7F3D0]',
    activeBorder: 'border-[#047857] ring-2 ring-[#047857]/20',
    accentText: 'text-[#047857]',
    buttonBg: 'bg-[#047857]',
    buttonHover: 'hover:bg-[#065F46]',
    softSurface: 'bg-[#D1FAE5]',
    ringColor: 'focus-visible:outline-[#047857]',
  },
  {
    name: 'Iris Violet',
    cardBg: 'bg-[#F5F3FF] hover:bg-[#EDE9FE]/75',
    stageBg: 'bg-gradient-to-br from-[#F5F3FF] via-[#F9F7FF] to-[#EDE9FE]',
    border: 'border-[#DDD6FE]',
    activeBorder: 'border-[#6D28D9] ring-2 ring-[#6D28D9]/20',
    accentText: 'text-[#6D28D9]',
    buttonBg: 'bg-[#6D28D9]',
    buttonHover: 'hover:bg-[#5B21B6]',
    softSurface: 'bg-[#EDE9FE]',
    ringColor: 'focus-visible:outline-[#6D28D9]',
  },
];

export function getQuoteTheme(id: number): QuoteColorTheme {
  const index = Math.abs(id) % QUOTE_COLOR_THEMES.length;
  return QUOTE_COLOR_THEMES[index];
}

export const SOURCE_LABELS: Record<string, string> = {
  auto: 'Auto Rotate',
  dummyjson: 'DummyJSON',
  quoteshub: 'QuotesHub',
  zenquotes: 'ZenQuotes',
};

export function formatSourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source;
}

export function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed);
}

export function formatRecordCode(id: number): string {
  return `No. ${String(id).padStart(3, '0')}`;
}
