import React, { useState, useEffect } from 'react';
import { Power, Activity } from 'lucide-react';

const AgentCard = ({ name, role, icon: Icon, color, status, initialStatus = 'idle', version = '2.4.1', onActivate }) => {
  const [localStatus, setLocalStatus] = useState(initialStatus || status || 'idle');

  useEffect(() => {
    if (status !== undefined) {
      setLocalStatus(status);
    }
  }, [status]);

  const getStatusColor = () => {
    if (localStatus === 'working') return 'var(--accent-neon)';
    if (localStatus === 'idle') return 'var(--accent-gold)';
    return '#ef4444'; // Desconectado (offline)
  };

  const getStatusText = () => {
    if (localStatus === 'working') return 'Analizando Dataset...';
    if (localStatus === 'idle') return 'En Espera (Standby)';
    return 'Desconectado';
  };

  const handleToggle = () => {
    if (onActivate) {
      if (localStatus === 'idle') {
        onActivate();
      }
    } else {
      setLocalStatus(prev => {
        if (prev === 'offline') return 'idle';
        return prev === 'idle' ? 'working' : 'idle';
      });
    }
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
      
      {/* Background glow when working */}
      {localStatus === 'working' && (
        <div style={{
          position: 'absolute', top: '-50px', right: '-50px',
          width: '150px', height: '150px',
          background: `radial-gradient(circle, ${color}33 0%, transparent 70%)`,
          borderRadius: '50%', filter: 'blur(20px)',
          animation: 'pulse 2s infinite'
        }} />
      )}

      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ 
            padding: '1rem', 
            borderRadius: '16px', 
            backgroundColor: `${color}1A`,
            border: `1px solid ${color}33`
          }}>
            <Icon color={color} size={32} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{name}</h3>
            <p className="subtitle" style={{ color: color }}>{role}</p>
          </div>
        </div>
        
        <button 
          onClick={handleToggle}
          disabled={onActivate && localStatus === 'working'}
          style={{ 
            background: 'transparent',
            border: `1px solid ${getStatusColor()}40`,
            borderRadius: '50%',
            width: '40px', height: '40px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: (onActivate && localStatus === 'working') ? 'not-allowed' : 'pointer',
            color: getStatusColor(),
            transition: 'all 0.2s ease',
            boxShadow: localStatus === 'working' ? `0 0 15px ${getStatusColor()}33` : 'none',
            opacity: (onActivate && localStatus === 'working') ? 0.7 : 1
          }}
          title={localStatus === 'offline' ? 'Activar Agente' : 'Cambiar Estado'}
        >
          <Power size={18} />
        </button>
      </header>

      <div style={{ 
        backgroundColor: 'rgba(0,0,0,0.3)', 
        borderRadius: '8px', 
        padding: '1rem',
        border: '1px solid var(--border-light)',
        fontFamily: 'monospace',
        fontSize: '0.85rem',
        color: 'var(--text-secondary)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: getStatusColor() }}>
            <Activity size={14} className={localStatus === 'working' ? 'pulse-icon' : ''} />
            {getStatusText()}
          </span>
          <span>v{version}</span>
        </div>
        {localStatus === 'working' ? (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
            <span style={{ color: 'var(--accent-blue)' }}>&gt;</span> Ejecutando ciclo de evaluación...<br/>
            <span style={{ color: 'var(--accent-blue)' }}>&gt;</span> Escuchando logs del sistema.
          </div>
        ) : (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.5rem', marginTop: '0.5rem', color: 'rgba(255,255,255,0.3)' }}>
            <span style={{ color: 'rgba(255,255,255,0.2)' }}>&gt;</span> Agente en standby.<br/>
            <span style={{ color: 'rgba(255,255,255,0.2)' }}>&gt;</span> Presiona el botón de encendido para activar.
          </div>
        )}
      </div>

    </div>
  );
};

export default AgentCard;
