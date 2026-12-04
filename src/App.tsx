import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchiveSection } from './components/ArchiveSection.tsx';
import { PayloadInspector } from './components/PayloadInspector.tsx';
import { QuoteStage } from './components/QuoteStage.tsx';
import {
  formatSourceLabel,
  type FetchQuoteResponse,
  type HistoryResponse,
  type HistoryStats,
  type QuoteRecord,
  type RequestedSource,
} from './types/quote.ts';

const EMPTY_STATS: HistoryStats = {
  totalCount: 0,
  favoriteCount: 0,
  distinctAuthors: 0,
  activeSources: 0,
};

export default function App() {
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [stats, setStats] = useState<HistoryStats>(EMPTY_STATS);
  const [activeQuote, setActiveQuote] = useState<QuoteRecord | null>(null);
  const [requestedSource, setRequestedSource] = useState<RequestedSource>('auto');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sourceFilter, setSourceFilter] = useState('all');

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hasBootstrappedRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);

  const loadHistory = useCallback(
    async (opts?: { search?: string; favorites?: boolean; source?: string }) => {
      const params = new URLSearchParams();
      const s = opts?.search ?? searchQuery;
      const fav = opts?.favorites ?? favoritesOnly;
      const src = opts?.source ?? sourceFilter;

      if (s.trim()) params.set('search', s.trim());
      if (fav) params.set('favoritesOnly', 'true');
      if (src && src !== 'all') params.set('source', src);

      const queryString = params.toString();
      const url = queryString ? `/api/history?${queryString}` : '/api/history';
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to load quote history (HTTP ${response.status}).`);
      }
      const data = (await response.json()) as HistoryResponse;
      setQuotes(data.quotes);
      setStats(data.stats);
      return data;
    },
    [searchQuery, favoritesOnly, sourceFilter]
  );

  const fetchNewQuote = useCallback(
    async (sourceOverride?: RequestedSource) => {
      setIsFetchingQuote(true);
      setErrorMessage(null);
      setFallbackNotice(null);

      try {
        const chosenSource = sourceOverride ?? requestedSource;
        const response = await fetch('/api/quotes/fetch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ source: chosenSource }),
        });

        const payload = (await response.json()) as FetchQuoteResponse & { error?: string };
        if (!response.ok) {
          throw new Error(payload.error || `Upstream quote fetch failed (HTTP ${response.status}).`);
        }

        setActiveQuote(payload.quote);
        setStats(payload.stats);

        if (payload.fallbackUsed) {
          setFallbackNotice(
            `${formatSourceLabel(chosenSource)} was temporarily unavailable; served via ${formatSourceLabel(payload.quote.source)} fallback and saved to history.`
          );
        }

        await loadHistory();
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Unable to fetch quote.');
      } finally {
        setIsFetchingQuote(false);
      }
    },
    [requestedSource, loadHistory]
  );

  useEffect(() => {
    if (hasBootstrappedRef.current) return;
    hasBootstrappedRef.current = true;

    (async () => {
      try {
        const data = await loadHistory({ search: '', favorites: false, source: 'all' });
        if (data.quotes.length > 0) {
          setActiveQuote(data.quotes[0]);
        } else {
          await fetchNewQuote('auto');
        }
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Unable to initialize archive.');
      } finally {
        setIsInitialLoading(false);
      }
    })();
  }, [loadHistory, fetchNewQuote]);

  useEffect(() => {
    if (isInitialLoading) return;
    const timer = window.setTimeout(() => {
      loadHistory().catch((error) => {
        setErrorMessage(error instanceof Error ? error.message : 'Unable to filter archive.');
      });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchQuery, favoritesOnly, sourceFilter, isInitialLoading, loadHistory]);

  const handleToggleFavorite = async (quote: QuoteRecord) => {
    const nextFavorite = !quote.isFavorite;
    try {
      const response = await fetch(`/api/history/${quote.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite: nextFavorite }),
      });
      if (!response.ok) {
        throw new Error('Failed to update favorite status.');
      }
      const data = (await response.json()) as { quote: QuoteRecord; stats: HistoryStats };
      setStats(data.stats);
      if (activeQuote?.id === data.quote.id) {
        setActiveQuote(data.quote);
      }
      await loadHistory();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to update favorite.');
    }
  };

  const handleDeleteQuote = async (id: number) => {
    try {
      const response = await fetch(`/api/history/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        throw new Error('Failed to delete quote record.');
      }
      const data = (await response.json()) as { deletedId: number; stats: HistoryStats };
      setStats(data.stats);
      const updated = await loadHistory();
      if (activeQuote?.id === id) {
        setActiveQuote(updated.quotes[0] ?? null);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to delete record.');
    }
  };

  const handleClearHistory = async () => {
    try {
      const response = await fetch('/api/history', { method: 'DELETE' });
      if (!response.ok) {
        throw new Error('Failed to clear quote history.');
      }
      const data = (await response.json()) as { cleared: boolean; stats: HistoryStats };
      setStats(data.stats);
      setQuotes([]);
      setActiveQuote(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to clear archive.');
    }
  };

  const handleCopyQuote = async (quote: QuoteRecord) => {
    try {
      await navigator.clipboard.writeText(`“${quote.quote}” — ${quote.author}`);
      setCopiedId(quote.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
      }, 1800);
    } catch {
      setErrorMessage('Clipboard access was denied by the browser.');
    }
  };

  const handleSelectQuote = (quote: QuoteRecord) => {
    setActiveQuote(quote);
    setFallbackNotice(null);
    document.getElementById('stage')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenFavorites = () => {
    setFavoritesOnly(true);
    document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenInspector = () => {
    setShowInspector(true);
    window.setTimeout(() => {
      document.getElementById('inspector')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF5F5] via-[#F4F9FF] to-[#F3F0FF] text-[#18181B]">
      {/* Spectrum Accent Ribbon */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full bg-[linear-gradient(90deg,#E11D48,#F59E0B,#10B981,#0284C7,#6D28D9)]"
      />

      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-[#E4E4E7]/80 bg-white/80 backdrop-blur-md">
        <div className="max-w-[1160px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#stage"
            className="font-serif text-xl font-bold tracking-tight bg-gradient-to-r from-[#BE123C] via-[#6D28D9] to-[#0369A1] bg-clip-text text-transparent whitespace-nowrap shrink-0"
          >
            Commonplace
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B]"
          >
            <a
              href="#stage"
              className="hover:text-[#0369A1] hover:underline decoration-[#0369A1] underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Reader
            </a>
            <a
              href="#archive"
              onClick={() => setFavoritesOnly(false)}
              className="hover:text-[#047857] hover:underline decoration-[#047857] underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Archive
            </a>
            <button
              type="button"
              onClick={handleOpenFavorites}
              className="hover:text-[#BE123C] hover:underline decoration-[#BE123C] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Favorites
            </button>
            <button
              type="button"
              onClick={handleOpenInspector}
              className="hover:text-[#6D28D9] hover:underline decoration-[#6D28D9] underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              API Inspector
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => fetchNewQuote()}
              disabled={isFetchingQuote}
              className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-[#BE123C] to-[#6D28D9] hover:from-[#9F1239] hover:to-[#5B21B6] disabled:opacity-60 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9]"
            >
              {isFetchingQuote ? 'Fetching…' : 'Fetch Quote'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-6 md:px-10">
        {/* Hero Quote Reading Stage */}
        <QuoteStage
          quote={activeQuote}
          isLoading={isInitialLoading}
          isFetching={isFetchingQuote}
          requestedSource={requestedSource}
          onChangeSource={setRequestedSource}
          onFetchNew={() => fetchNewQuote()}
          onToggleFavorite={handleToggleFavorite}
          onCopyQuote={handleCopyQuote}
          copiedId={copiedId}
          showInspector={showInspector}
          onToggleInspector={() => setShowInspector((prev) => !prev)}
          fallbackNotice={fallbackNotice}
          errorMessage={errorMessage}
          onDismissError={() => setErrorMessage(null)}
        />

        {/* Collapsible Live External API Inspector */}
        {showInspector && <PayloadInspector quote={activeQuote} />}

        {/* Full-Width Color-Coded KPI Strip */}
        <section
          aria-label="Archive summary metrics"
          className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-4"
        >
          <div className="p-5 rounded-2xl bg-[#F0F9FF] border border-[#BAE6FD]">
            <p className="text-xs font-medium text-[#0369A1]">Archived Quotes</p>
            <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-[#0C4A6E]">
              {stats.totalCount}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3]">
            <p className="text-xs font-medium text-[#BE123C]">Saved Favorites</p>
            <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-[#881337]">
              {stats.favoriteCount}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0]">
            <p className="text-xs font-medium text-[#047857]">Distinct Authors</p>
            <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-[#064E3B]">
              {stats.distinctAuthors}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A]">
            <p className="text-xs font-medium text-[#B45309]">External APIs Used</p>
            <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-[#78350F]">
              {stats.activeSources}
            </p>
          </div>
        </section>

        {/* Persistent Database History */}
        <ArchiveSection
          quotes={quotes}
          activeQuoteId={activeQuote?.id ?? null}
          isLoading={isInitialLoading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          favoritesOnly={favoritesOnly}
          onFavoritesOnlyChange={setFavoritesOnly}
          sourceFilter={sourceFilter}
          onSourceFilterChange={setSourceFilter}
          onSelectQuote={handleSelectQuote}
          onToggleFavorite={handleToggleFavorite}
          onCopyQuote={handleCopyQuote}
          onDeleteQuote={handleDeleteQuote}
          onClearHistory={handleClearHistory}
          copiedId={copiedId}
          totalCount={stats.totalCount}
        />
      </main>
    </div>
  );
}
