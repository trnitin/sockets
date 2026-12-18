/**
 * Binance live-price backend (ES modules).
 *
 * Two jobs:
 *   1. REST  GET /api/symbols   -> list of tradable symbols (from Binance, cached)
 *   2. WS    ws://localhost:PORT -> relays live price ticks for ONE symbol per client
 *
 * Data flow:  browser  <-->  THIS server  <-->  Binance
 *
 * The browser never talks to Binance here. It subscribes through us, and we open
 * (and clean up) the upstream Binance stream on its behalf. That is the "backend
 * socket relay" pattern — the part worth practising.
 */

import http from "node:http";
import express from "express";
import cors from "cors";
import { WebSocketServer, WebSocket } from "ws";

const PORT = process.env.PORT || 4000;
const BINANCE_REST = "https://api.binance.com/api/v3/exchangeInfo";
const BINANCE_WS_BASE = "wss://stream.binance.com:9443/ws";

// ---------------------------------------------------------------------------
// REST: symbol list (cached so we don't hammer Binance on every page load)
// ---------------------------------------------------------------------------
const app = express();
app.use(cors());

let symbolsCache = null;
let symbolsCacheAt = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

app.get("/api/symbols", async (_req, res) => {
  try {
    const now = Date.now();
    if (!symbolsCache || now - symbolsCacheAt > CACHE_TTL) {
      const r = await fetch(BINANCE_REST); // global fetch (Node 18+)
      if (!r.ok) throw new Error(`Binance responded ${r.status}`);
      const data = await r.json();
      symbolsCache = data.symbols
        .filter((s) => s.status === "TRADING")
        .map((s) => ({ symbol: s.symbol, base: s.baseAsset, quote: s.quoteAsset }));
      symbolsCacheAt = now;
      console.log(`Cached ${symbolsCache.length} symbols from Binance`);
    }
    res.json({ count: symbolsCache.length, symbols: symbolsCache });
  } catch (err) {
    console.error("Failed to fetch symbols:", err.message);
    res.status(502).json({ error: "Failed to fetch symbols from Binance" });
  }
});

// ---------------------------------------------------------------------------
// WebSocket: one upstream Binance stream per connected browser client
// ---------------------------------------------------------------------------
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

wss.on("connection", (client) => {
  let upstream = null;      // the Binance socket for THIS client
  let currentSymbol = null;

  const closeUpstream = () => {
    if (!upstream) return;
    upstream.removeAllListeners();
    if (
      upstream.readyState === WebSocket.OPEN ||
      upstream.readyState === WebSocket.CONNECTING
    ) {
      upstream.close();
    }
    upstream = null;
  };

  const subscribe = (symbol) => {
    closeUpstream(); // swap: only one symbol streamed at a time
    currentSymbol = symbol;

    // miniTicker = lightweight 1s rollup: close/open/high/low/volume
    const streamName = `${symbol.toLowerCase()}@miniTicker`;
    upstream = new WebSocket(`${BINANCE_WS_BASE}/${streamName}`);

    upstream.on("open", () =>
      send(client, { type: "status", symbol, status: "connected" })
    );

    upstream.on("message", (raw) => {
      // Ignore late messages from a stream we've already swapped away from.
      if (symbol !== currentSymbol) return;
      try {
        const t = JSON.parse(raw.toString());
        send(client, {
          type: "tick",
          symbol: t.s,
          price: t.c, // last price
          open: t.o,
          high: t.h,
          low: t.l,
          volume: t.v,
          eventTime: t.E,
        });
      } catch {
        /* ignore malformed frame */
      }
    });

    upstream.on("error", (e) =>
      send(client, { type: "status", symbol, status: "error", message: e.message })
    );

    upstream.on("close", () => {
      if (symbol === currentSymbol) {
        send(client, { type: "status", symbol, status: "disconnected" });
      }
    });
  };

  client.on("message", (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (msg.action === "subscribe" && typeof msg.symbol === "string") {
      subscribe(msg.symbol.toUpperCase());
    } else if (msg.action === "unsubscribe") {
      closeUpstream();
      currentSymbol = null;
    }
  });

  // Always clean up the upstream when the browser goes away.
  client.on("close", closeUpstream);
  client.on("error", closeUpstream);
});

function send(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
}

server.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
  console.log(`  REST:  GET http://localhost:${PORT}/api/symbols`);
  console.log(`  WS:    ws://localhost:${PORT}`);
});
