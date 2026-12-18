// Single place that knows where the backend lives.
const HTTP_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

// ws://... derived from http://...  (or wss:// from https://)
export const WS_URL = HTTP_BASE.replace(/^http/, "ws");

export async function fetchSymbols() {
  const res = await fetch(`${HTTP_BASE}/api/symbols`);
  if (!res.ok) throw new Error(`Failed to load symbols (${res.status})`);
  return res.json(); // { count, symbols: [{ symbol, base, quote }] }
}
