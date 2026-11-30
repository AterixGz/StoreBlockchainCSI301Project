import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import CreateProduct from "./pages/CreateProduct";
import Dashboard from "./pages/Dashboard";
import HomePage from "./pages/HomePage";
import ProductDetail from "./pages/ProductDetail";

export default function App() {
  const [account, setAccount] = useState("");

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white text-gray-900">
        <Navbar account={account} setAccount={setAccount} />

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="rounded-2xl border border-gray-200/80 bg-white/70 p-6 backdrop-blur-sm sm:p-8">
            <Routes>
              <Route path="/" element={<HomePage account={account} />} />
              <Route path="/product/:id" element={<ProductDetail account={account} />} />
              <Route path="/create" element={<CreateProduct account={account} />} />
              <Route path="/dashboard" element={<Dashboard account={account} />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  );
}
