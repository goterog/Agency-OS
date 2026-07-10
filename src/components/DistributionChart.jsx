import React, { useMemo } from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ZAxis, Legend } from 'recharts';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="glass-panel" style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.2)', backgroundColor: 'rgba(15, 17, 21, 0.95)' }}>
        <p style={{ fontWeight: 'bold', marginBottom: '0.5rem', fontSize: '0.9rem' }}>{data.title}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <span style={{ 
            fontSize: '0.65rem', 
            padding: '0.15rem 0.4rem', 
            borderRadius: '4px', 
            textTransform: 'uppercase',
            fontWeight: '600',
            backgroundColor: data.type === 'Casa' ? 'rgba(59, 130, 246, 0.2)' :
                             data.type === 'Departamento' ? 'rgba(16, 185, 129, 0.2)' :
                             data.type === 'Terreno' ? 'rgba(251, 191, 36, 0.2)' : 'rgba(168, 85, 247, 0.2)',
            color: data.type === 'Casa' ? '#60a5fa' :
                   data.type === 'Departamento' ? '#34d399' :
                   data.type === 'Terreno' ? '#fbbf24' : '#c084fc'
          }}>
            {data.type}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{data.zone}</span>
        </div>
        <p className="subtitle" style={{ fontSize: '0.8rem', margin: '0.15rem 0' }}>Superficie: <strong>{data.area_m2} m²</strong></p>
        <p className="subtitle" style={{ fontSize: '0.8rem', margin: '0.15rem 0' }}>Precio: <strong>${data.price.toLocaleString('es-MX')} /mes</strong></p>
        {data.phone && data.phone !== 'Sin teléfono' && (
          <p className="subtitle" style={{ fontSize: '0.8rem', margin: '0.15rem 0' }}>Teléfono: <strong>{data.phone}</strong></p>
        )}
        <p style={{ color: 'var(--accent-gold)', marginTop: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>
          Opportunity Score: {data.opportunity_score}
        </p>
      </div>
    );
  }
  return null;
};

const categoryColors = {
  'Casa': '#3b82f6',
  'Departamento': '#10b981',
  'Terreno': '#fbbf24',
  'Comercial': '#a855f7'
};

const DistributionChart = ({ properties }) => {
  // Setup data for scatter: x = area, y = price, z = opportunity_score (bubble size)
  const data = useMemo(() => properties.map(p => ({
    ...p,
    z: p.opportunity_score
  })), [properties]);

  const hasCategories = useMemo(() => properties.some(p => p.type), [properties]);

  const casaData = data.filter(p => p.type === 'Casa');
  const deptoData = data.filter(p => p.type === 'Departamento');
  const terrenoData = data.filter(p => p.type === 'Terreno');
  const comercialData = data.filter(p => p.type === 'Comercial');

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', animationDelay: '0.5s', height: '400px' }}>
      <h3 style={{ marginBottom: '1rem' }}>Distribución de Mercado (Precio vs. Superficie)</h3>
      <div style={{ width: '100%', height: '310px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
            <XAxis dataKey="area_m2" type="number" name="Superficie (m²)" unit=" m²" stroke="var(--text-secondary)" fontSize={11} />
            <YAxis dataKey="price" type="number" name="Precio" unit=" MXN" stroke="var(--text-secondary)" 
                   tickFormatter={(tick) => `$${tick/1000}k`} fontSize={11} />
            <ZAxis dataKey="z" type="number" range={[60, 350]} name="Score" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
            <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', color: 'var(--text-secondary)' }} />
            
            {hasCategories ? (
              <>
                <Scatter name="Casa" data={casaData} fill={categoryColors['Casa']} fillOpacity={0.75} />
                <Scatter name="Departamento" data={deptoData} fill={categoryColors['Departamento']} fillOpacity={0.75} />
                <Scatter name="Terreno" data={terrenoData} fill={categoryColors['Terreno']} fillOpacity={0.75} />
                <Scatter name="Comercial" data={comercialData} fill={categoryColors['Comercial']} fillOpacity={0.75} />
              </>
            ) : (
              <Scatter name="Propiedades" data={data} fill="#3b82f6" fillOpacity={0.75} />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default DistributionChart;

