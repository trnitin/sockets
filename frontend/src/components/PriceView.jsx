import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

/**
 * Presentational price card, shared by both relay and direct modes.
 * It only receives { tick, status } — it doesn't care where they came from.
 */
export default function PriceView({ symbol, tick, status, mode }) {
  const [dir, setDir] = useState(""); // "up" | "down" — flashes the price
  const prevPrice = useRef(null);

  useEffect(() => {
    if (!tick) return;
    const p = parseFloat(tick.price);
    if (prevPrice.current != null) {
      if (p > prevPrice.current) setDir("up");
      else if (p < prevPrice.current) setDir("down");
    }
    prevPrice.current = p;
  }, [tick]);

  return (
    <main className="detail">
      <Link to="/" className="back">
        ← All symbols
      </Link>
      <h2>{symbol}</h2>
      <div className="detail__meta">
        <span className={`badge badge--${mode}`}>
          {mode === "direct" ? "direct → Binance" : "via backend relay"}
        </span>
        <span className={`status status--${status}`}>● {status}</span>
      </div>

      {tick ? (
        <div className="price-card">
          <div className={`price price--${dir}`}>{formatPrice(tick.price)}</div>
          <dl className="stats">
            <div>
              <dt>Open</dt>
              <dd>{formatPrice(tick.open)}</dd>
            </div>
            <div>
              <dt>High</dt>
              <dd>{formatPrice(tick.high)}</dd>
            </div>
            <div>
              <dt>Low</dt>
              <dd>{formatPrice(tick.low)}</dd>
            </div>
            <div>
              <dt>Volume</dt>
              <dd>{Number(tick.volume).toLocaleString()}</dd>
            </div>
          </dl>
          <p className="muted">
            Updated {new Date(tick.eventTime).toLocaleTimeString()}
          </p>
        </div>
      ) : (
        <p className="muted">Waiting for first tick…</p>
      )}
    </main>
  );
}

function formatPrice(v) {
  return Number(v).toLocaleString(undefined, { maximumFractionDigits: 8 });
}
