import React from 'react';
import SummaryCards from '../components/SummaryCards';
import DistributionChart from '../components/DistributionChart';
import MarketGrid from '../components/MarketGrid';
import propertiesData from '../data/properties.json';

const MarketIntel = () => {
  return (
    <main className="main-content">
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

      {/* Dashboard Widgets */}
      <SummaryCards properties={propertiesData} />
      
      <div className="grid-bisection">
        <DistributionChart properties={propertiesData} />
        <MarketGrid properties={propertiesData} />
      </div>
    </main>
  );
};

export default MarketIntel;
