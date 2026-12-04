import { useState } from 'react';
import { Bookmark, Check, Copy, Search, Trash2, ArrowUpRight } from 'lucide-react';
import {
  formatRecordCode,
  formatSourceLabel,
  formatTimestamp,
  getQuoteTheme,
  type QuoteRecord,
} from '../types/quote.ts';

interface ArchiveSectionProps {
  quotes: QuoteRecord[];
  activeQuoteId: number | null;
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  favoritesOnly: boolean;
  onFavoritesOnlyChange: (value: boolean) => void;
  sourceFilter: string;
  onSourceFilterChange: (value: string) => void;
  onSelectQuote: (quote: QuoteRecord) => void;
  onToggleFavorite: (quote: QuoteRecord) => void;
  onCopyQuote: (quote: QuoteRecord) => void;
  onDeleteQuote: (id: number) => void;
  onClearHistory: () => void;
  copiedId: number | null;
  totalCount: number;
}

const SOURCE_FILTER_OPTIONS = [
  { id: 'all', label: 'All Sources', activeClass: 'bg-[#6D28D9] text-white shadow-xs' },
  { id: 'dummyjson', label: 'DummyJSON', activeClass: 'bg-[#0369A1] text-white shadow-xs' },
  { id: 'quoteshub', label: 'QuotesHub', activeClass: 'bg-[#047857] text-white shadow-xs' },
  { id: 'zenquotes', label: 'ZenQuotes', activeClass: 'bg-[#BE123C] text-white shadow-xs' },
];

export function ArchiveSection({
  quotes,
  activeQuoteId,
  isLoading,
  searchQuery,
  onSearchChange,
  favoritesOnly,
  onFavoritesOnlyChange,
  sourceFilter,
  onSourceFilterChange,
  onSelectQuote,
  onToggleFavorite,
  onCopyQuote,
  onDeleteQuote,
  onClearHistory,
  copiedId,
  totalCount,
}: ArchiveSectionProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <section id="archive" className="pt-12 pb-20">
      {/* Section Heading & Clear Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="font-serif text-2xl md:text-3xl font-semibold tracking-tight text-[#18181B]">
            Saved Quote History
          </h2>
          <p className="text-sm text-[#52525B] mt-1.5">
            Every external API fetch is persisted in SQLite. Select any card to load it in the reader.
          </p>
        </div>

        {totalCount > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-[#BE123C] hover:bg-[#9F1239] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3.5 py-2 text-xs font-medium text-[#3F3F46] bg-white border border-[#E4E4E7] hover:bg-[#F4F4F5] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#52525B] bg-white hover:text-[#BE123C] border border-[#E4E4E7] hover:border-[#FDA4AF] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear History</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#6D28D9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search quote text, author, or topic…"
            aria-label="Search saved quotes"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E4E4E7] rounded-xl text-[#18181B] placeholder:text-[#71717A] focus:border-[#6D28D9] focus:outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* All vs Favorites Segmented Control */}
          <div
            role="group"
            aria-label="Filter by saved status"
            className="inline-flex items-center p-1 bg-white border border-[#E4E4E7] rounded-xl"
          >
            <button
              type="button"
              onClick={() => onFavoritesOnlyChange(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                !favoritesOnly
                  ? 'bg-[#0369A1] text-white shadow-xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              All Quotes
            </button>
            <button
              type="button"
              onClick={() => onFavoritesOnlyChange(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                favoritesOnly
                  ? 'bg-[#BE123C] text-white shadow-xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              Favorites
            </button>
          </div>

          {/* Source Filter */}
          <div
            role="group"
            aria-label="Filter by external API source"
            className="inline-flex items-center p-1 bg-white border border-[#E4E4E7] rounded-xl overflow-x-auto max-w-full"
          >
            {SOURCE_FILTER_OPTIONS.map((option) => {
              const active = sourceFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onSourceFilterChange(option.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? option.activeClass
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* History List / Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="p-6 bg-white/70 border border-[#E4E4E7] rounded-2xl animate-pulse space-y-4"
            >
              <div className="h-3.5 w-40 bg-[#E4E4E7] rounded" />
              <div className="h-5 w-full bg-[#E4E4E7] rounded" />
              <div className="h-5 w-3/4 bg-[#E4E4E7] rounded" />
              <div className="h-4 w-28 bg-[#E4E4E7] rounded" />
            </div>
          ))}
        </div>
      ) : quotes.length === 0 ? (
        <div className="py-16 px-6 text-center bg-gradient-to-br from-[#FFF1F2] via-[#F5F3FF] to-[#F0F9FF] border border-[#DDD6FE] rounded-2xl">
          <p className="font-serif text-xl text-[#18181B]">
            {totalCount === 0
              ? 'Your quote archive is empty'
              : 'No archived quotes match your current filters'}
          </p>
          <p className="text-sm text-[#52525B] mt-2 max-w-md mx-auto">
            {totalCount === 0
              ? 'Click Fetch Quote in the header or New Quote above to pull a quote from an external API and record it here.'
              : 'Try clearing the search query or switching back to All Sources.'}
          </p>
          {(searchQuery || favoritesOnly || sourceFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onFavoritesOnlyChange(false);
                onSourceFilterChange('all');
              }}
              className="mt-5 px-4 py-2 text-xs font-medium text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-xl transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quotes.map((item) => {
            const isActive = activeQuoteId === item.id;
            const isCopied = copiedId === item.id;
            const theme = getQuoteTheme(item.id);

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between p-6 rounded-2xl border transition-colors duration-150 ${theme.cardBg} ${
                  isActive ? theme.activeBorder : theme.border
                }`}
              >
                <div>
                  {/* Unboxed Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52525B] font-mono tabular-nums mb-4">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={`${theme.accentText} font-semibold`}>
                        {formatRecordCode(item.id)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#27272A]">
                        {formatSourceLabel(item.source)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimestamp(item.createdAt)}</span>
                    </div>
                    {isActive && (
                      <span className={`font-sans text-xs font-semibold ${theme.accentText}`}>
                        Currently Viewing
                      </span>
                    )}
                  </div>

                  {/* Quote Content */}
                  <button
                    type="button"
                    onClick={() => onSelectQuote(item)}
                    className={`text-left w-full group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${theme.ringColor} rounded`}
                  >
                    <p className="font-serif text-lg leading-relaxed text-[#18181B] transition-colors">
                      “{item.quote}”
                    </p>
                  </button>

                  <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                    <span className={`font-semibold ${theme.accentText}`}>
                      — {item.author}
                    </span>
                    {item.tags.length > 0 && (
                      <>
                        <span className="text-[#71717A]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-[#52525B]">
                          {item.tags.join(', ')}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className={`mt-6 pt-4 border-t ${theme.border} flex items-center justify-between gap-2`}>
                  <button
                    type="button"
                    onClick={() => onSelectQuote(item)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${theme.accentText} hover:underline underline-offset-2 py-1.5 whitespace-nowrap cursor-pointer`}
                  >
                    <span>Load in Reader</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(item)}
                      aria-label={item.isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                      aria-pressed={item.isFavorite}
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        item.isFavorite
                          ? 'text-white bg-[#BE123C]'
                          : 'text-[#52525B] bg-white/70 hover:bg-white hover:text-[#BE123C]'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${item.isFavorite ? 'fill-white' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onCopyQuote(item)}
                      aria-label="Copy quote"
                      className="p-2 rounded-lg text-[#52525B] bg-white/70 hover:bg-white hover:text-[#18181B] transition-colors cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className={`w-4 h-4 ${theme.accentText}`} aria-hidden="true" />
                      ) : (
                        <Copy className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteQuote(item.id)}
                      aria-label={`Delete quote ${formatRecordCode(item.id)}`}
                      className="p-2 rounded-lg text-[#52525B] bg-white/70 hover:bg-[#FFE4E6] hover:text-[#BE123C] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
