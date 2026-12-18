# Binance Live — WebSocket demo (relay + direct)

A small full-stack app that lists Binance symbols and streams live prices for the
one you pick — **two ways**, so you can compare them:

```
 RELAY mode:   browser  <--WS-->  Node backend  <--WS-->  Binance
 DIRECT mode:  browser  <--------------- WS ------------>  Binance
                         |
                         +-- REST /api/symbols  (cached list, backend)
```

Pick the source on the home page (a toggle), then choose a symbol.

**Relay vs direct — the trade-off (good system-design answer):**
- *Direct* is simpler: the browser connects straight to Binance's stream URL and
  parses Binance's raw frame itself. But every browser hits Binance directly
  (their rate limits, their payload shape), and you can't add auth, hide an API
  key, aggregate, or fan a stream out to many clients.
- *Relay* puts your Node server in the middle: it owns the upstream connection,
  normalises the payload, and can secure/aggregate/multiplex. It's the same shape
  as a broker/order forwarder, just read-only. More moving parts, far more control.

## What it does
1. Backend fetches the tradable-symbol list from Binance `exchangeInfo` (cached 5 min)
   and serves it at `GET /api/symbols`.
2. Frontend home page loads that list into a **combobox with autocomplete**
   (type-to-filter, arrow-key navigation).
3. Selecting a symbol routes to `/symbol/:SYMBOL`.
4. The detail page opens a WebSocket to the backend, subscribes to that symbol,
   and renders live price + open/high/low/volume, flashing green/red on each move.

## Requirements
- Node 18+ (uses the global `fetch`). You're on 22 — fine.

## Run it (two terminals)

Backend:
```bash
cd backend
npm install
npm run dev        # http://localhost:4000   (npm start also works)
```

Frontend:
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Open http://localhost:5173, search e.g. `BTCUSDT`, select it, watch it tick.

> Default ports are 4000 (backend) and 5173 (frontend). To change the backend
> port, set `PORT` in `backend/.env`; then set `VITE_API_URL` in `frontend/.env`.

## Files worth reading
- `backend/server.js` — REST cache + per-client WS **relay** with lifecycle cleanup.
- `frontend/src/useSymbolSocket.js` — relay client: open on mount, **clean up on
  unmount / symbol change**. Forgetting that cleanup is how you leak sockets.
- `frontend/src/useBinanceDirectSocket.js` — **direct** client: connect straight to
  Binance, parse its raw frame. Read it next to the relay hook to feel the contrast.
- `frontend/src/components/PriceView.jsx` — one presentational card, fed by either
  hook. It doesn't know (or care) where the ticks came from.
- `frontend/src/components/SymbolSearch.jsx` — combobox with keyboard nav, reused
  by both modes.

## Notes
- In dev, React 18 **StrictMode** mounts → unmounts → remounts once, so you'll see
  the socket connect, disconnect, and reconnect on first load. That's expected and
  proves the cleanup works; it doesn't happen in a production build.
- `miniTicker` is a ~1s rollup. For raw trades swap the stream to `@trade`, or for
  the full 24h ticker use `@ticker` (see `subscribe()` in `server.js`).
- One symbol is streamed per client at a time; selecting a new one swaps the
  upstream. Extending it to multiplex several streams per client is a good next rep.

## Ideas to extend (good practice)
- Multiplex several symbols over one client socket (track a Set of streams).
- Auto-reconnect with backoff if the Binance socket drops.
- A tiny in-memory price history + a sparkline on the detail page.
- Convert to TypeScript (type the WS message shapes — a clean exercise).
