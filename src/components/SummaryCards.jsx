import React from 'react';
import { TrendingUp, Home, DollarSign, Target } from 'lucide-react';

const SummaryCards = ({ properties }) => {
  const totalListings = properties.length;
  const avgPrice = totalListings > 0 ? Math.round(properties.reduce((acc, curr) => acc + curr.price, 0) / totalListings) : 0;
  
  // Calculate average price per m2
  const totalM2 = properties.reduce((acc, curr) => acc + (curr.area_m2 || 0), 0);
  const avgPriceM2 = totalM2 > 0 ? Math.round(properties.reduce((acc, curr) => acc + (curr.price || 0), 0) / totalM2) : 0;

  const formatCurrency = (val) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(val);

  // Category counts
  const counts = properties.reduce((acc, curr) => {
    const t = curr.type || 'Casa';
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="grid-kpis">
      <div className="glass-panel animate-fade-in" style={{ padding: '1.25rem', animationDelay: '0.1s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ width: '100%' }}>
            <h4 className="subtitle">Propiedades Analizadas</h4>
            <h2 style={{ fontSize: '2rem', marginTop: '0.25rem' }}>{totalListings}</h2>
            
            {/* Category breakdown */}
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                Casa: {counts.Casa || 0}
              </span>
              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                Depto: {counts.Departamento || 0}
              </span>
              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.2)' }}>
                Terr: {counts.Terreno || 0}
              </span>
              <span style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
                Com: {counts.Comercial || 0}
              </span>
            </div>
          </div>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', flexShrink: 0 }}>
            <Home color="var(--accent-blue)" size={24} />
          </div>
        </div>
      </div>

      <div className="glass-panel animate-fade-in" style={{ padding: '1.25rem', animationDelay: '0.2s', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h4 className="subtitle">Precio Renta Promedio</h4>
            <h2 className="text-gradient" style={{ fontSize: '2rem', marginTop: '0.25rem' }}>
              {formatCurrency(avgPrice)}
            </h2>
          </div>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(251, 191, 36, 0.1)', borderRadius: '12px' }}>
            <DollarSign color="var(--accent-gold)" size={24} />
          </div>
        </div>
      </div>

      <div className="glass-panel animate-fade-in" style={{ padding: '1.25rem', animationDelay: '0.3s', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h4 className="subtitle">Rentabilidad Promedio ($/m²)</h4>
            <h2 style={{ fontSize: '2rem', marginTop: '0.25rem' }}>
              {formatCurrency(avgPriceM2)}
            </h2>
          </div>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px' }}>
            <TrendingUp color="var(--accent-neon)" size={24} />
          </div>
        </div>
      </div>

      <div className="glass-panel animate-fade-in" style={{ padding: '1.25rem', animationDelay: '0.4s', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h4 className="subtitle">Oportunidades (Score &gt; 85)</h4>
            <h2 style={{ fontSize: '2rem', marginTop: '0.25rem' }}>
              {properties.filter(p => p.opportunity_score > 85).length}
            </h2>
          </div>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '12px' }}>
            <Target color="#ef4444" size={24} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SummaryCards;

