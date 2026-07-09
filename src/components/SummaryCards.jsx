import React, { useMemo } from 'react';
import { TrendingUp, Home, DollarSign, Target } from 'lucide-react';

const KpiCard = ({ title, value, valueClassName, icon: Icon, iconColor, iconBgColor, animationDelay }) => (
  <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', animationDelay }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div>
        <h4 className="subtitle">{title}</h4>
        <h2 className={valueClassName} style={{ fontSize: '2rem', marginTop: '0.5rem' }}>
          {value}
        </h2>
      </div>
      <div style={{ padding: '0.75rem', backgroundColor: iconBgColor, borderRadius: '12px' }}>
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
      totalM2 += p.area_m2;
      if (p.opportunity_score > 85) {
        oppCount++;
      }
    }

    const calculatedAvgPrice = len > 0 ? Math.round(totalPrice / len) : 0;
    const calculatedAvgPriceM2 = totalM2 > 0 ? Math.round((calculatedAvgPrice * len) / totalM2) : 0;

    return {
      totalListings: len,
      avgPrice: calculatedAvgPrice,
      avgPriceM2: calculatedAvgPriceM2,
      highOpportunityCount: oppCount
    };
  }, [properties]);

  const formatCurrency = (val) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val);

  return (
    <div className="grid-kpis">
      <KpiCard
        title="Propiedades Analizadas"
        value={totalListings}
        icon={Home}
        iconColor="var(--accent-blue)"
        iconBgColor="rgba(59, 130, 246, 0.1)"
        animationDelay="0.1s"
      />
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
        value={properties.filter(p => p.opportunity_score > 85).length}
        icon={Target}
        iconColor="#ef4444"
        iconBgColor="rgba(239, 68, 68, 0.1)"
        animationDelay="0.4s"
      />
    </div>
  );
};

export default SummaryCards;
