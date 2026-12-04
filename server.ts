import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  clearAllQuotes,
  deleteQuoteById,
  getHistoryStats,
  insertQuote,
  listQuotes,
  setQuoteFavorite,
} from './server/db.ts';
import { fetchExternalQuote, type RequestedSource } from './server/quoteProviders.ts';

const VALID_SOURCES = new Set<string>(['auto', 'dummyjson', 'quoteshub', 'zenquotes']);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/history', (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const favoritesOnly = req.query.favoritesOnly === 'true';
    const source = typeof req.query.source === 'string' ? req.query.source : undefined;

    const quotes = listQuotes({ search, favoritesOnly, source });
    const stats = getHistoryStats();
    res.json({ quotes, stats });
  });

  app.post('/api/quotes/fetch', async (req, res) => {
    const requestedRaw = typeof req.body?.source === 'string' ? req.body.source : 'auto';
    const requestedSource: RequestedSource = VALID_SOURCES.has(requestedRaw)
      ? (requestedRaw as RequestedSource)
      : 'auto';

    try {
      const { normalized, fallbackUsed } = await fetchExternalQuote(requestedSource);
      const savedQuote = insertQuote(normalized);
      const stats = getHistoryStats();
      res.status(201).json({
        quote: savedQuote,
        stats,
        fallbackUsed,
        requestedSource,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch quote from external API.';
      res.status(502).json({ error: message });
    }
  });

  app.patch('/api/history/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid quote record ID.' });
      return;
    }

    const isFavorite = req.body?.isFavorite;
    if (typeof isFavorite !== 'boolean') {
      res.status(400).json({ error: 'isFavorite boolean field is required.' });
      return;
    }

    const updated = setQuoteFavorite(id, isFavorite);
    if (!updated) {
      res.status(404).json({ error: 'Quote record not found.' });
      return;
    }

    const stats = getHistoryStats();
    res.json({ quote: updated, stats });
  });

  app.delete('/api/history/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid quote record ID.' });
      return;
    }

    const deleted = deleteQuoteById(id);
    if (!deleted) {
      res.status(404).json({ error: 'Quote record not found.' });
      return;
    }

    const stats = getHistoryStats();
    res.json({ deletedId: id, stats });
  });

  app.delete('/api/history', (_req, res) => {
    clearAllQuotes();
    const stats = getHistoryStats();
    res.json({ cleared: true, stats });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Commonplace server running on http://0.0.0.0:${port}`);
  });
}

startServer();
