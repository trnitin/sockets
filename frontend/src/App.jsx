import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import SymbolDetail from "./pages/SymbolDetail.jsx";

export default function App() {
  return (
    <div className="app">
      <header className="app__header">
        <h1>Binance Live</h1>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/symbol/:symbol" element={<SymbolDetail />} />
      </Routes>
    </div>
  );
}
