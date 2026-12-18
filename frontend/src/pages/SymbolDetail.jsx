import { useParams, useSearchParams } from "react-router-dom";
import { useSymbolSocket } from "../useSymbolSocket.js";
import { useBinanceDirectSocket } from "../useBinanceDirectSocket.js";
import PriceView from "../components/PriceView.jsx";

/**
 * Picks the socket source from ?mode= and renders the shared PriceView.
 * Two tiny wrappers keep the Rules of Hooks happy: each calls exactly one hook,
 * unconditionally, so we never open both sockets at once.
 */
export default function SymbolDetail() {
  const { symbol } = useParams();
  const [params] = useSearchParams();
  const mode = params.get("mode") === "direct" ? "direct" : "backend";

  return mode === "direct" ? (
    <DirectView symbol={symbol} />
  ) : (
    <RelayView symbol={symbol} />
  );
}

function RelayView({ symbol }) {
  const { tick, status } = useSymbolSocket(symbol);
  return <PriceView symbol={symbol} tick={tick} status={status} mode="backend" />;
}

function DirectView({ symbol }) {
  const { tick, status } = useBinanceDirectSocket(symbol);
  return <PriceView symbol={symbol} tick={tick} status={status} mode="direct" />;
}
