import { Bookmark, Check, Code2, Copy, RefreshCw, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  formatRecordCode,
  formatSourceLabel,
  formatTimestamp,
  getQuoteTheme,
  QUOTE_COLOR_THEMES,
  type QuoteRecord,
  type RequestedSource,
} from '../types/quote.ts';

interface QuoteStageProps {
  quote: QuoteRecord | null;
  isLoading: boolean;
  isFetching: boolean;
  requestedSource: RequestedSource;
  onChangeSource: (source: RequestedSource) => void;
  onFetchNew: () => void;
  onToggleFavorite: (quote: QuoteRecord) => void;
  onCopyQuote: (quote: QuoteRecord) => void;
  copiedId: number | null;
  showInspector: boolean;
  onToggleInspector: () => void;
  fallbackNotice: string | null;
  errorMessage: string | null;
  onDismissError: () => void;
}

const SOURCE_OPTIONS: Array<{ id: RequestedSource; label: string; activeClass: string }> = [
  { id: 'auto', label: 'Auto Rotate', activeClass: 'bg-[#6D28D9] text-white shadow-xs' },
  { id: 'dummyjson', label: 'DummyJSON', activeClass: 'bg-[#0369A1] text-white shadow-xs' },
  { id: 'quoteshub', label: 'QuotesHub', activeClass: 'bg-[#047857] text-white shadow-xs' },
  { id: 'zenquotes', label: 'ZenQuotes', activeClass: 'bg-[#BE123C] text-white shadow-xs' },
];

export function QuoteStage({
  quote,
  isLoading,
  isFetching,
  requestedSource,
  onChangeSource,
  onFetchNew,
  onToggleFavorite,
  onCopyQuote,
  copiedId,
  showInspector,
  onToggleInspector,
  fallbackNotice,
  errorMessage,
  onDismissError,
}: QuoteStageProps) {
  const isCopied = quote !== null && copiedId === quote.id;
  const theme = quote ? getQuoteTheme(quote.id) : QUOTE_COLOR_THEMES[1];

  return (
    <section id="stage" className="pt-8 pb-10 md:pt-12 md:pb-12">
      {/* Toolbar: Source API Switcher & Inspector Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-[#3F3F46] whitespace-nowrap">
            External API
          </span>
          <div
            role="group"
            aria-label="External quote API source"
            className="inline-flex items-center p-1 bg-white/90 border border-[#E4E4E7] rounded-xl shadow-xs overflow-x-auto max-w-full"
          >
            {SOURCE_OPTIONS.map((option) => {
              const active = requestedSource === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onChangeSource(option.id)}
                  aria-pressed={active}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] ${
                    active
                      ? option.activeClass
                      : 'text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleInspector}
          aria-expanded={showInspector}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] ${
            showInspector
              ? 'bg-[#1E1B4B] text-white border-[#1E1B4B]'
              : 'bg-white text-[#3F3F46] border-[#E4E4E7] hover:border-[#6D28D9] hover:text-[#6D28D9]'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showInspector ? 'Hide API Inspector' : 'Inspect API Payload'}</span>
        </button>
      </div>

      {/* Recoverable Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start justify-between gap-4 p-4 bg-[#FFE4E6] border border-[#FDA4AF] rounded-xl text-sm text-[#9F1239]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="text-xs font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Fallback Notice */}
      {fallbackNotice && !errorMessage && (
        <div
          role="status"
          className="mb-6 flex items-center gap-2 text-xs font-medium text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-xl px-4 py-2.5"
        >
          <AlertCircle className="w-3.5 h-3.5 text-[#B45309] shrink-0" aria-hidden="true" />
          <span>{fallbackNotice}</span>
        </div>
      )}

      {/* Colorful Editorial Reading Stage Card */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-8 md:p-14 transition-colors duration-200 ${theme.stageBg} ${theme.border}`}
      >
        {isLoading && !quote ? (
          <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading quote">
            <div className="h-4 w-56 bg-white/70 rounded" />
            <div className="space-y-3">
              <div className="h-9 w-full max-w-3xl bg-white/70 rounded" />
              <div className="h-9 w-5/6 max-w-2xl bg-white/70 rounded" />
              <div className="h-9 w-2/3 max-w-xl bg-white/70 rounded" />
            </div>
            <div className="h-5 w-40 bg-white/70 rounded" />
          </div>
        ) : quote ? (
          <AnimatePresence mode="wait">
            <motion.article
              key={quote.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative max-w-4xl"
            >
              {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#52525B] font-mono tabular-nums mb-6">
                <span className={`${theme.accentText} font-semibold`}>
                  {formatRecordCode(quote.id)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#18181B] font-medium">
                  {formatSourceLabel(quote.source)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatTimestamp(quote.createdAt)}</span>
                <span aria-hidden="true">·</span>
                <span>{quote.latencyMs} ms</span>
                {quote.tags.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={`font-sans font-medium ${theme.accentText}`}>
                      {quote.tags.join(', ')}
                    </span>
                  </>
                )}
              </div>

              {/* Quote Body */}
              <blockquote className="font-serif text-[clamp(1.75rem,3.4vw,2.85rem)] leading-[1.24] tracking-[-0.015em] text-[#18181B]">
                “{quote.quote}”
              </blockquote>

              {/* Attribution */}
              <div className="mt-7 flex flex-wrap items-center justify-between gap-6">
                <p className={`text-base md:text-lg font-semibold ${theme.accentText}`}>
                  — {quote.author}
                </p>
              </div>

              {/* Action Row */}
              <div className="mt-10 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onFetchNew}
                  disabled={isFetching}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white ${theme.buttonBg} ${theme.buttonHover} disabled:opacity-60 rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${theme.ringColor}`}
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isFetching ? 'Fetching Quote…' : 'New Quote'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(quote)}
                  aria-pressed={quote.isFavorite}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${theme.ringColor} ${
                    quote.isFavorite
                      ? 'bg-[#BE123C] text-white border-[#BE123C]'
                      : 'bg-white/90 text-[#27272A] border-white hover:bg-white'
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${quote.isFavorite ? 'fill-white' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{quote.isFavorite ? 'Saved to Favorites' : 'Favorite'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onCopyQuote(quote)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-white/90 text-[#27272A] border border-white hover:bg-white rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${theme.ringColor}`}
                >
                  {isCopied ? (
                    <>
                      <Check className={`w-4 h-4 ${theme.accentText}`} aria-hidden="true" />
                      <span className={theme.accentText}>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </motion.article>
          </AnimatePresence>
        ) : (
          <div className="py-6 max-w-xl">
            <h1 className="font-serif text-3xl text-[#18181B] mb-3">
              No quote loaded yet
            </h1>
            <p className="text-sm text-[#52525B] mb-6 leading-relaxed">
              Fetch a live quote from an external API. Every fetched entry is normalized and automatically stored in your database archive.
            </p>
            <button
              type="button"
              onClick={onFetchNew}
              disabled={isFetching}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-xl transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isFetching ? 'Fetching Quote…' : 'Fetch First Quote'}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
