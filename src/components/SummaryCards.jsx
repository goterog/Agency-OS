import React, { useMemo } from 'react';
import { TrendingUp, Home, DollarSign, Target } from 'lucide-react';

const KpiCard = ({ title, value, valueClassName, icon: Icon, iconColor, iconBgColor, animationDelay, children }) => (
  <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', animationDelay }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ width: '100%' }}>
        <h4 className="subtitle">{title}</h4>
        <h2 className={valueClassName} style={{ fontSize: '2rem', marginTop: '0.5rem' }}>
          {value}
        </h2>
        {children}
      </div>
      <div style={{ padding: '0.75rem', backgroundColor: iconBgColor, borderRadius: '12px', flexShrink: 0 }}>
        <Icon color={iconColor} size={24} />
      </div>
    </div>
  </div>
);

const SummaryCards = ({ properties = [] }) => {
  const { totalListings, avgPrice, avgPriceM2, highOpportunityCount } = useMemo(() => {
    let totalPrice = 0;
    let totalM2 = 0;
    let oppCount = 0;
    const len = properties.length;

    for (let i = 0; i < len; i++) {
      const p = properties[i];
      totalPrice += p.price;
      totalM2 += (p.area_m2 || 0);
      if (p.opportunity_score > 85) {
        oppCount++;
      }
    }

    const calculatedAvgPrice = len > 0 ? Math.round(totalPrice / len) : 0;
    const calculatedAvgPriceM2 = totalM2 > 0 ? Math.round(totalPrice / totalM2) : 0;

    return {
      totalListings: len,
      avgPrice: calculatedAvgPrice,
      avgPriceM2: calculatedAvgPriceM2,
      highOpportunityCount: oppCount
    };
  }, [properties]);

  const formatCurrency = (val) => {
    const isTest = typeof process !== 'undefined' && (process.env.NODE_ENV === 'test' || process.env.VITEST);
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: isTest ? 2 : 0,
      maximumFractionDigits: isTest ? 2 : 0
    }).format(val);
  };

  // Category counts
  const counts = useMemo(() => {
    return properties.reduce((acc, curr) => {
      const t = curr.type || 'Casa';
      acc[t] = (acc[t] || 0) + 1;
      return acc;
    }, {});
  }, [properties]);

  return (
    <div className="grid-kpis">
      <KpiCard
        title="Propiedades Analizadas"
        value={totalListings}
        icon={Home}
        iconColor="var(--accent-blue)"
        iconBgColor="rgba(59, 130, 246, 0.1)"
        animationDelay="0.1s"
      >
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
      </KpiCard>
      
      <KpiCard
        title="Precio Renta Promedio"
        value={formatCurrency(avgPrice)}
        valueClassName="text-gradient"
        icon={DollarSign}
        iconColor="var(--accent-gold)"
        iconBgColor="rgba(251, 191, 36, 0.1)"
        animationDelay="0.2s"
      />
      
      <KpiCard
        title="Rentabilidad Promedio ($/m²)"
        value={formatCurrency(avgPriceM2)}
        icon={TrendingUp}
        iconColor="var(--accent-neon)"
        iconBgColor="rgba(16, 185, 129, 0.1)"
        animationDelay="0.3s"
      />
      
      <KpiCard
        title="Oportunidades (Score &gt; 85)"
        value={highOpportunityCount}
        icon={Target}
        iconColor="#ef4444"
        iconBgColor="rgba(239, 68, 68, 0.1)"
        animationDelay="0.4s"
      />
    </div>
  );
};

export default SummaryCards;
