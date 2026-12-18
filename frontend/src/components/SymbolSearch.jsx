import { useMemo, useRef, useState } from "react";

/**
 * Combobox with autocomplete.
 *  - Full symbol list is already in memory, so filtering is instant
 *    (no debounce needed — debounce is for *network* calls, not local filters).
 *  - Keyboard support: ArrowUp / ArrowDown / Enter / Escape.
 *  - List is capped at 50 rows so rendering stays cheap.
 */
export default function SymbolSearch({ symbols, onSelect }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const blurTimer = useRef(null);

  const matches = useMemo(() => {
    const q = query.trim().toUpperCase();
    const base = q ? symbols.filter((s) => s.symbol.includes(q)) : symbols;
    return base.slice(0, 50);
  }, [query, symbols]);

  const choose = (sym) => {
    setQuery(sym);
    setOpen(false);
    onSelect(sym);
  };

  const onKeyDown = (e) => {
    if (!open) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlight((h) => Math.min(h + 1, matches.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlight((h) => Math.max(h - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (matches[highlight]) choose(matches[highlight].symbol);
        break;
      case "Escape":
        setOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div className="combo">
      <input
        className="combo__input"
        type="text"
        placeholder="Search a symbol, e.g. BTCUSDT"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          // delay so a click on an option still registers
          blurTimer.current = setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={open}
        aria-controls="symbol-list"
        autoComplete="off"
      />
      {open && matches.length > 0 && (
        <ul className="combo__list" id="symbol-list" role="listbox">
          {matches.map((s, i) => (
            <li
              key={s.symbol}
              role="option"
              aria-selected={i === highlight}
              className={`combo__option ${i === highlight ? "is-active" : ""}`}
              onMouseDown={(e) => {
                // onMouseDown (not onClick) fires before input blur
                e.preventDefault();
                choose(s.symbol);
              }}
              onMouseEnter={() => setHighlight(i)}
            >
              <span className="combo__symbol">{s.symbol}</span>
              <span className="muted">
                {s.base}/{s.quote}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
