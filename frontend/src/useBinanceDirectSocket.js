import { useEffect, useState } from "react";

const BINANCE_WS_BASE = "wss://stream.binance.com:9443/ws";

/**
 * DIRECT mode: the browser connects straight to Binance, no backend in between.
 *
 * Contrast with useSymbolSocket (relay mode):
 *   - No subscribe message — for a single raw stream you just connect to the
 *     stream URL and frames start arriving.
 *   - The browser must know Binance's native payload shape (t.c, t.o, …) and
 *     normalise it itself. In relay mode the backend did that for us.
 *   - Simpler, but: every browser hits Binance directly (their rate limits, their
 *     shape), and you can't add auth, hide an API key, aggregate, or fan-out.
 *     That trade-off is the system-design talking point.
 */
export function useBinanceDirectSocket(symbol) {
  const [tick, setTick] = useState(null);
  const [status, setStatus] = useState("connecting");

  useEffect(() => {
    if (!symbol) return;

    const stream = `${symbol.toLowerCase()}@miniTicker`;
    const ws = new WebSocket(`${BINANCE_WS_BASE}/${stream}`);
    setStatus("connecting");
    setTick(null);

    ws.onopen = () => setStatus("connected");
    ws.onmessage = (ev) => {
      let t;
      try {
        t = JSON.parse(ev.data);
      } catch {
        return;
      }
      // Normalise Binance's raw miniTicker frame to the same shape the UI expects.
      setTick({
        symbol: t.s,
        price: t.c,
        open: t.o,
        high: t.h,
        low: t.l,
        volume: t.v,
        eventTime: t.E,
      });
    };
    ws.onclose = () => setStatus("disconnected");
    ws.onerror = () => setStatus("error");

    return () => ws.close();
  }, [symbol]);

  return { tick, status };
}
