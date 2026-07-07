import React, { useMemo } from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ZAxis } from 'recharts';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="glass-panel" style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.2)' }}>
        <p style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>{data.title}</p>
        <p className="subtitle">M²: {data.area_m2}</p>
        <p className="subtitle">Precio: ${data.price.toLocaleString('es-MX')}</p>
        <p className="subtitle">Zona: {data.zone}</p>
        <p style={{ color: 'var(--accent-gold)', marginTop: '0.5rem', fontSize: '0.85rem' }}>
          Score: {data.opportunity_score}
        </p>
      </div>
    );
  }
  return null;
};

const DistributionChart = ({ properties }) => {
  // Setup data for scatter: x = area, y = price, z = opportunity_score (bubble size)
  const data = useMemo(() => properties.map(p => ({
    ...p,
    z: p.opportunity_score
  })), [properties]);

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', animationDelay: '0.5s', height: '400px' }}>
      <h3 style={{ marginBottom: '1.5rem' }}>Distribución de Mercado (Precio vs. Superficie)</h3>
      <div style={{ width: '100%', height: '300px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
            <XAxis dataKey="area_m2" type="number" name="Superficie (m²)" unit=" m²" stroke="var(--text-secondary)" />
            <YAxis dataKey="price" type="number" name="Precio" unit=" MXN" stroke="var(--text-secondary)" 
                   tickFormatter={(tick) => `$${tick/1000}k`} />
            <ZAxis dataKey="z" type="number" range={[50, 400]} name="Score" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
            <Scatter name="Propiedades" data={data} fill="var(--accent-blue)" fillOpacity={0.7} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default DistributionChart;
