import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchSymbols } from "../api.js";
import SymbolSearch from "../components/SymbolSearch.jsx";

export default function Home() {
  const [symbols, setSymbols] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [mode, setMode] = useState("backend"); // backend | direct
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    fetchSymbols()
      .then((data) => {
        if (cancelled) return;
        setSymbols(data.symbols);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "loading") return <p className="muted">Loading symbols…</p>;
  if (status === "error")
    return <p className="error">Couldn’t load symbols. Is the backend running?</p>;

  return (
    <main className="home">
      <p className="muted">{symbols.length} trading symbols loaded</p>

      <div className="toggle" role="group" aria-label="Price source">
        <button
          className={`toggle__btn ${mode === "backend" ? "is-active" : ""}`}
          onClick={() => setMode("backend")}
        >
          Via backend relay
        </button>
        <button
          className={`toggle__btn ${mode === "direct" ? "is-active" : ""}`}
          onClick={() => setMode("direct")}
        >
          Direct to Binance
        </button>
      </div>

      <SymbolSearch
        symbols={symbols}
        onSelect={(sym) => navigate(`/symbol/${sym}?mode=${mode}`)}
      />
    </main>
  );
}
