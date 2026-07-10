import React, { useState } from 'react';
import SummaryCards from '../components/SummaryCards';
import DistributionChart from '../components/DistributionChart';
import MarketGrid from '../components/MarketGrid';
import propertiesData from '../data/properties.json';

const MarketIntel = () => {
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [sortBy, setSortBy] = useState('opportunity');
  const [discardedIds, setDiscardedIds] = useState([]);
  const [showAll, setShowAll] = useState(false);

  // Toggle discard property ID
  const handleDiscard = (id) => {
    setDiscardedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Process data (Category filter)
  let processedData = [...propertiesData];
  if (selectedCategory !== 'Todos') {
    processedData = processedData.filter(p => p.type === selectedCategory);
  }

  // Sort data
  if (sortBy === 'price_asc') {
    processedData.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price_desc') {
    processedData.sort((a, b) => b.price - a.price);
  } else {
    processedData.sort((a, b) => b.opportunity_score - a.opportunity_score);
  }

  // Filtered dataset for KPIs and charts (excl. discarded)
  const activeProperties = processedData.filter(p => !discardedIds.includes(p.id));

  return (
    <main className="main-content" style={{ animation: 'fadeIn 0.4s ease' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Overview de Mercado</h1>
          <p className="subtitle" style={{ marginTop: '0.25rem' }}>Análisis de rentas en Santiago, N.L. y áreas aledañas.</p>
        </div>
        <button style={{ 
          background: 'var(--text-primary)', 
          color: 'var(--bg-dark)', 
          border: 'none', 
          padding: '0.75rem 1.5rem', 
          borderRadius: '99px',
          fontWeight: '600',
          cursor: 'pointer',
          transition: 'var(--transition-fast)'
        }}
        onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
        onMouseOut={(e) => e.target.style.transform = 'scale(1)'}>
          Exportar Reporte
        </button>
      </header>

      {/* KPI Cards (based on active/non-discarded properties) */}
      <SummaryCards properties={activeProperties} />

      {/* Toolbar for category filtering and sorting */}
      <div className="filter-toolbar animate-fade-in" style={{ animationDelay: '0.15s' }}>
        <div className="filter-buttons">
          {['Todos', 'Casa', 'Departamento', 'Terreno', 'Comercial'].map(cat => (
            <button
              key={cat}
              className={`filter-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Ordenar por:</span>
          <select 
            className="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="opportunity">Mayor Score Oportunidad</option>
            <option value="price_asc">Precio: Menor a Mayor</option>
            <option value="price_desc">Precio: Mayor a Menor</option>
          </select>
        </div>
      </div>
      
      <div className="grid-bisection">
        {/* Scatter Chart (only active properties) */}
        <DistributionChart properties={activeProperties} />
        
        {/* Market Grid (displays all processed properties, with option to discard) */}
        <MarketGrid 
          properties={processedData} 
          discardedIds={discardedIds} 
          onDiscard={handleDiscard}
          showAll={showAll}
          setShowAll={setShowAll}
        />
      </div>
    </main>
  );
};

export default MarketIntel;

