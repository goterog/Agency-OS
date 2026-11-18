import React, { useMemo } from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ZAxis, Legend } from 'recharts';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const isSale = data.operation === 'Venta';
    return (
      <div className="glass-panel" style={{ padding: '1rem', border: '1px solid rgba(255,255,255,0.2)', backgroundColor: 'rgba(15, 17, 21, 0.95)' }}>
        <p style={{ fontWeight: 'bold', marginBottom: '0.5rem', fontSize: '0.9rem' }}>{data.title}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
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
          {data.seller_type === 'directo' && (
            <span style={{
              fontSize: '0.65rem',
              padding: '0.15rem 0.4rem',
              borderRadius: '4px',
              fontWeight: '600',
              backgroundColor: 'rgba(16, 185, 129, 0.2)',
              color: '#34d399'
            }}>
              Trato Directo
            </span>
          )}
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{data.zone}</span>
        </div>
        <p className="subtitle" style={{ fontSize: '0.8rem', margin: '0.15rem 0' }}>
          Superficie: <strong>{data.raw_area_m2 ?? data.area_m2} m²</strong>
        </p>
        <p className="subtitle" style={{ fontSize: '0.8rem', margin: '0.15rem 0' }}>
          Precio: <strong>${Number(data.price || 0).toLocaleString('es-MX')} {isSale ? 'MXN (Venta)' : '/mes'}</strong>
        </p>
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

const DistributionChart = ({ properties = [] }) => {
  const hasCategories = useMemo(() => properties.some(p => p.type), [properties]);

  // Setup data for scatter: x = area, y = price, z = opportunity_score (bubble size)
  // Si una propiedad de categoría tiene area_m2 = 0 (común en terrenos/locales sin m² especificados),
  // se asigna una superficie estimada de visualización para que no colapse el eje X en Recharts.
  const data = useMemo(() => properties.map(p => {
    if (!hasCategories) {
      return {
        ...p,
        z: p.opportunity_score
      };
    }
    const fallbackArea = p.type === 'Terreno' ? 300 : p.type === 'Comercial' ? 75 : p.type === 'Departamento' ? 70 : 140;
    return {
      ...p,
      raw_area_m2: p.area_m2,
      area_m2: p.area_m2 > 0 ? p.area_m2 : fallbackArea,
      z: p.opportunity_score
    };
  }), [properties, hasCategories]);

  const seriesByCategory = useMemo(() => {
    if (!hasCategories) return [];
    const categories = ['Casa', 'Departamento', 'Terreno', 'Comercial'];
    return categories
      .map(cat => ({
        name: cat,
        color: categoryColors[cat],
        items: data.filter(p => (p.type || 'Casa') === cat)
      }))
      .filter(group => group.items.length > 0);
  }, [data, hasCategories]);

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', animationDelay: '0.5s', height: '400px' }}>
      <h3 style={{ marginBottom: '1rem' }}>Distribución de Mercado (Precio vs. Superficie)</h3>
      <div style={{ width: '100%', height: '310px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
            <XAxis dataKey="area_m2" type="number" name="Superficie (m²)" unit=" m²" stroke="var(--text-secondary)" fontSize={11} />
            <YAxis dataKey="price" type="number" name="Precio" unit=" MXN" stroke="var(--text-secondary)" 
                   tickFormatter={(tick) => tick >= 1000000 ? `$${(tick/1000000).toFixed(1)}M` : `$${Math.round(tick/1000)}k`} fontSize={11} />
            <ZAxis dataKey="z" type="number" range={[60, 350]} name="Score" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
            <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', color: 'var(--text-secondary)' }} />
            
            {hasCategories && seriesByCategory.length > 0 ? (
              seriesByCategory.map(series => (
                <Scatter
                  key={series.name}
                  name={series.name}
                  data={series.items}
                  fill={series.color}
                  fillOpacity={0.75}
                />
              ))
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
