import React, { useState } from 'react';
import { Power, Terminal, Activity } from 'lucide-react';

// eslint-disable-next-line no-unused-vars
const AgentCard = ({ name, role, icon: Icon, color, initialStatus = 'idle' }) => {
  // Status can be 'idle', 'working', 'offline'
  const [status, setStatus] = useState(initialStatus);

  const toggleStatus = () => {
    setStatus(prev => prev === 'offline' ? 'idle' : (prev === 'working' ? 'idle' : 'working'));
  };

  const getStatusColor = () => {
    if (status === 'working') return 'var(--accent-neon)';
    if (status === 'idle') return 'var(--accent-gold)';
    return '#ef4444'; // Red for offline
  };

  const getStatusText = () => {
    if (status === 'working') return 'Analizando Dataset...';
    if (status === 'idle') return 'En Espera (Standby)';
    return 'Desconectado';
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
      
      {/* Background glow when working */}
      {status === 'working' && (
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
          onClick={toggleStatus}
          style={{ 
            background: 'transparent',
            border: `1px solid ${getStatusColor()}40`,
            borderRadius: '50%',
            width: '40px', height: '40px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            color: getStatusColor(),
            transition: 'all 0.2s ease',
            boxShadow: status === 'working' ? `0 0 15px ${getStatusColor()}33` : 'none'
          }}
          title={status === 'offline' ? 'Activar Agente' : 'Cambiar Estado'}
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
            <Activity size={14} className={status === 'working' ? 'pulse-icon' : ''} />
            {getStatusText()}
          </span>
          <span>v2.4.1</span>
        </div>
        {status === 'working' && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
            <span style={{ color: 'var(--accent-blue)' }}>&gt;</span> Ejecutando ciclo de evaluación...<br/>
            <span style={{ color: 'var(--accent-blue)' }}>&gt;</span> 12 nuevos eventos detectados.
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes pulse {
          0% { opacity: 0.5; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.05); }
          100% { opacity: 0.5; transform: scale(0.95); }
        }
        .pulse-icon {
          animation: pulse 1.5s infinite;
        }
      `}} />
    </div>
  );
};

export default AgentCard;
