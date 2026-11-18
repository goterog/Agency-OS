import React from 'react';
import { MapPin, Bed, Bath, Maximize, Phone, ExternalLink, EyeOff, Eye, Handshake, Building2 } from 'lucide-react';

const MarketGrid = ({ properties, discardedIds = [], onDiscard, showAll, setShowAll }) => {
  const limit = 9;
  const visibleProperties = showAll ? properties : properties.slice(0, limit);

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', animationDelay: '0.6s', gridColumn: '1 / -1' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h3 style={{ margin: 0 }}>Inventario de Propiedades ({properties.length} encontradas)</h3>
        {properties.length > limit && (
          <button 
            onClick={() => setShowAll(!showAll)}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--border-light)',
              color: 'var(--text-primary)',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: '500',
              transition: 'var(--transition-fast)'
            }}
            onMouseOver={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
            onMouseOut={(e) => e.target.style.background = 'rgba(255,255,255,0.05)'}
          >
            {showAll ? 'Mostrar menos' : `Mostrar todas (${properties.length})`}
          </button>
        )}
      </div>
      <div className="properties-grid">
        {visibleProperties.map(property => {
          const isDiscarded = discardedIds.includes(property.id);
          const badgeClass = `badge badge-${property.type?.toLowerCase() || 'casa'}`;
          const isDirect = property.seller_type === 'directo';
          const isSale = property.operation === 'Venta';
          
          return (
            <div 
              key={property.id} 
              className="property-card"
              style={{
                opacity: isDiscarded ? 0.4 : 1,
                border: isDiscarded
                  ? '1px dashed rgba(239, 68, 68, 0.3)'
                  : isDirect
                  ? '1px solid rgba(16, 185, 129, 0.3)'
                  : '1px solid var(--border-light)',
                backgroundColor: isDiscarded ? 'rgba(239, 68, 68, 0.02)' : 'rgba(255, 255, 255, 0.02)'
              }}
            >
              <div>
                {/* Header: Badges & Title */}
                <div className="property-card-header">
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className={badgeClass}>
                        {property.type || 'Casa'}
                      </span>
                      {property.operation && (
                        <span
                          className="badge"
                          style={{
                            backgroundColor: isSale ? 'rgba(251, 191, 36, 0.15)' : 'rgba(59, 130, 246, 0.12)',
                            color: isSale ? '#fbbf24' : '#93c5fd',
                            border: isSale ? '1px solid rgba(251, 191, 36, 0.3)' : '1px solid rgba(59, 130, 246, 0.25)'
                          }}
                        >
                          {property.operation}
                        </span>
                      )}
                      {property.seller_type && (
                        <span
                          className="badge"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.2rem',
                            backgroundColor: isDirect ? 'rgba(16, 185, 129, 0.16)' : 'rgba(156, 163, 175, 0.12)',
                            color: isDirect ? '#34d399' : '#9ca3af',
                            border: isDirect ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(156, 163, 175, 0.2)'
                          }}
                        >
                          {isDirect ? <Handshake size={11} /> : <Building2 size={11} />}
                          {isDirect ? 'Trato Directo' : 'Inmobiliaria'}
                        </span>
                      )}
                    </div>
                    
                    <span style={{ 
                      fontSize: '0.75rem', 
                      fontWeight: 'bold', 
                      color: property.opportunity_score > 85 ? 'var(--accent-gold)' : 'var(--text-secondary)',
                      backgroundColor: 'rgba(255,255,255,0.03)',
                      padding: '0.2rem 0.5rem',
                      borderRadius: '4px',
                      flexShrink: 0
                    }}>
                      Score: {property.opportunity_score}
                    </span>
                  </div>
                  
                  <h4 className="property-card-title" title={property.title}>
                    {property.title}
                  </h4>
                </div>

                {/* Location */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
                  <MapPin size={13} style={{ flexShrink: 0 }} /> 
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {property.zone}
                  </span>
                </div>

                {/* Features & Details */}
                <div className="property-card-features">
                  {property.bedrooms > 0 && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Bed size={13} /> {property.bedrooms} Rec.
                    </span>
                  )}
                  {property.bathrooms > 0 && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Bath size={13} /> {property.bathrooms} Baños
                    </span>
                  )}
                  {property.area_m2 > 0 && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Maximize size={13} /> {property.area_m2} m²
                    </span>
                  )}
                </div>

                {/* Contact phone */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-neon)', fontSize: '0.8rem', marginTop: '0.5rem' }}>
                  <Phone size={13} />
                  <span>{property.phone || 'Sin teléfono'}</span>
                </div>
              </div>

              <div>
                {/* Price section */}
                <div className="property-card-price-section">
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {isSale ? 'Precio de venta' : 'Renta mensual'}
                    </span>
                    <p style={{ fontWeight: 'bold', fontSize: '1.25rem', color: 'var(--text-primary)', margin: 0 }}>
                      ${Number(property.price || 0).toLocaleString('es-MX')}{' '}
                      <span style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--text-secondary)' }}>
                        {isSale ? 'MXN' : '/mes'}
                      </span>
                    </p>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
                    {property.source}
                  </span>
                </div>

                {/* Action buttons */}
                <div className="property-card-actions">
                  {property.link ? (
                    <a 
                      href={property.link} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn-action btn-primary-action"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                    >
                      Ver publicación <ExternalLink size={14} />
                    </a>
                  ) : (
                    <button className="btn-action btn-primary-action" style={{ opacity: 0.5, cursor: 'not-allowed' }} disabled>
                      Sin Enlace
                    </button>
                  )}
                  
                  <button 
                    onClick={() => onDiscard(property.id)} 
                    className={`btn-action ${isDiscarded ? '' : 'btn-discard'}`}
                    style={{ flexShrink: 0, width: '40px' }}
                    title={isDiscarded ? "Restaurar propiedad" : "Descartar de visualización"}
                  >
                    {isDiscarded ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {properties.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
          <p>No se encontraron propiedades que coincidan con los filtros aplicados.</p>
        </div>
      )}
    </div>
  );
};

export default MarketGrid;
