import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import MarketIntel from './pages/MarketIntel';
import AgentsManager from './pages/AgentsManager';
import DataHistory from './pages/DataHistory';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          {/* Default Route */}
          <Route index element={<MarketIntel />} />
          {/* Agents Route */}
          <Route path="agents" element={<AgentsManager />} />
          {/* History Route */}
          <Route path="history/:date" element={<DataHistory />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

