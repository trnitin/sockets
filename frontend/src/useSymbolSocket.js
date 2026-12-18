import { useEffect, useState } from "react";
import { WS_URL } from "./api.js";

/**
 * Opens a WebSocket to our backend, subscribes to one symbol, and returns the
 * latest tick plus a connection status.
 *
 * The effect re-runs whenever `symbol` changes: it tears the old socket down
 * (unsubscribe + close) and opens a fresh one. That cleanup is the whole game
 * with sockets in React — forget it and you leak connections.
 */
export function useSymbolSocket(symbol) {
  const [tick, setTick] = useState(null);
  const [status, setStatus] = useState("connecting");

  useEffect(() => {
    if (!symbol) return;

    const ws = new WebSocket(WS_URL);
    setStatus("connecting");
    setTick(null);

    ws.onopen = () => ws.send(JSON.stringify({ action: "subscribe", symbol }));

    ws.onmessage = (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === "tick") setTick(msg);
      else if (msg.type === "status") setStatus(msg.status);
    };

    ws.onclose = () => setStatus("disconnected");
    ws.onerror = () => setStatus("error");

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ action: "unsubscribe" }));
      }
      ws.close();
    };
  }, [symbol]);

  return { tick, status };
}
