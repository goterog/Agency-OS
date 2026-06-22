import React from 'react';
import { MapPin, Bed, Bath, Maximize } from 'lucide-react';

const MarketGrid = ({ properties }) => {
  const sortedProperties = [...properties].sort((a, b) => b.opportunity_score - a.opportunity_score);

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', animationDelay: '0.6s' }}>
      <h3 style={{ marginBottom: '1.5rem' }}>Inventario de Oportunidades</h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {sortedProperties.map(property => (
          <div key={property.id} style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem',
            backgroundColor: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            transition: 'background-color 0.2s ease',
            cursor: 'pointer'
          }} className="property-row">
            
            <div style={{ flex: '1' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                <span className={`badge ${property.status === 'available' ? 'badge-available' : 'badge-rented'}`}>
                  {property.status === 'available' ? 'Disp.' : 'Rent.'}
                </span>
                <h4 style={{ margin: 0 }}>{property.title}</h4>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <MapPin size={14} /> {property.zone}
                </span>
                <span>•</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Bed size={14} /> {property.bedrooms}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Bath size={14} /> {property.bathrooms}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Maximize size={14} /> {property.area_m2} m²
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', marginLeft: '1rem' }}>
              <p style={{ fontWeight: 'bold', fontSize: '1.25rem', color: 'var(--text-primary)' }}>
                ${property.price.toLocaleString('es-MX')}
              </p>
              <p style={{ color: property.opportunity_score > 85 ? 'var(--accent-gold)' : 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Score: {property.opportunity_score}
              </p>
            </div>
            
          </div>
        ))}
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .property-row:hover {
          background-color: rgba(255, 255, 255, 0.08) !important;
        }
      `}} />
    </div>
  );
};

export default MarketGrid;
