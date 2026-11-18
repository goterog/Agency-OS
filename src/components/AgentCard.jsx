import React, { useState, useEffect } from 'react';
import { Power, Activity } from 'lucide-react';

const metricLabels = {
  propiedades: 'Propiedades',
  tratoDirecto: 'Trato Directo',
  fuentes: 'Fuentes',
  topScore: 'Top Score',
  auditadas: 'Auditadas',
  zonas: 'Sub-zonas',
  medianaM2: 'Mediana $/m²',
  fichas: 'Fichas',
  contratos: 'Contratos',
  ahorroSugerido: 'Dto. Objetivo',
  destacadas: 'Destacadas',
  canal: 'Canal'
};

const AgentCard = ({
  name,
  role,
  icon: Icon,
  color,
  status,
  initialStatus = 'idle',
  version = '2.4.1',
  currentTask,
  lastRunAt,
  lastDurationSec,
  metrics,
  recentLogs = [],
  lastDeliverable,
  onActivate,
  onOpenDeliverable
}) => {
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
      if (localStatus !== 'working') {
        onActivate();
      }
    } else {
      setLocalStatus(prev => {
        if (prev === 'offline') return 'idle';
        return prev === 'idle' ? 'working' : 'idle';
      });
    }
  };

  const metricEntries = metrics ? Object.entries(metrics) : [];

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '1.5rem', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
      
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

      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ 
            padding: '0.9rem', 
            borderRadius: '16px', 
            backgroundColor: `${color}1A`,
            border: `1px solid ${color}33`,
            flexShrink: 0
          }}>
            <Icon color={color} size={28} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{name}</h3>
            <p className="subtitle" style={{ color: color, fontSize: '0.82rem', marginTop: '0.15rem' }}>{role}</p>
          </div>
        </div>
        
        <button 
          onClick={handleToggle}
          disabled={onActivate && localStatus === 'working'}
          style={{ 
            background: localStatus === 'working' ? `${getStatusColor()}1A` : 'transparent',
            border: `1px solid ${getStatusColor()}55`,
            borderRadius: '50%',
            width: '40px', height: '40px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: (onActivate && localStatus === 'working') ? 'not-allowed' : 'pointer',
            color: getStatusColor(),
            transition: 'all 0.2s ease',
            boxShadow: localStatus === 'working' ? `0 0 15px ${getStatusColor()}33` : 'none',
            opacity: (onActivate && localStatus === 'working') ? 0.7 : 1,
            flexShrink: 0
          }}
          title={localStatus === 'offline' ? 'Activar Agente' : 'Cambiar Estado'}
        >
          <Power size={18} />
        </button>
      </header>

      {/* Métricas rápidas del agente */}
      {metricEntries.length > 0 && (
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {metricEntries.map(([k, v]) => (
            <span
              key={k}
              style={{
                fontSize: '0.72rem',
                padding: '0.2rem 0.5rem',
                borderRadius: '6px',
                backgroundColor: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: 'var(--text-secondary)'
              }}
            >
              {metricLabels[k] || k}: <strong style={{ color: 'var(--text-primary)' }}>{v}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Mini-terminal de estado y actividad del agente */}
      <div style={{ 
        backgroundColor: 'rgba(0,0,0,0.35)', 
        borderRadius: '8px', 
        padding: '0.9rem',
        border: '1px solid var(--border-light)',
        fontFamily: 'monospace',
        fontSize: '0.8rem',
        color: 'var(--text-secondary)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', alignItems: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: getStatusColor(), fontWeight: '600' }}>
            <Activity size={14} className={localStatus === 'working' ? 'pulse-icon' : ''} />
            {getStatusText()}
          </span>
          <span style={{ fontSize: '0.72rem', opacity: 0.7 }}>
            {lastRunAt ? `Últ. ${lastRunAt} (${lastDurationSec}s)` : `v${version}`}
          </span>
        </div>

        {localStatus === 'working' ? (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.5rem', marginTop: '0.4rem' }}>
            <span style={{ color: 'var(--accent-blue)' }}>&gt;</span>{' '}
            {currentTask && currentTask !== 'En Espera (Standby)'
              ? currentTask
              : 'Ejecutando ciclo de evaluación...'}
            <br />
            <span style={{ color: 'var(--accent-blue)' }}>&gt;</span> Escuchando logs del sistema.
          </div>
        ) : recentLogs.length > 0 ? (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.5rem', marginTop: '0.4rem' }}>
            {recentLogs.slice(-2).map((l, idx) => (
              <div
                key={idx}
                style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  color: 'rgba(255,255,255,0.65)',
                  marginBottom: '0.15rem'
                }}
                title={l.text}
              >
                <span style={{ color }}>&gt;</span> {l.text}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.5rem', marginTop: '0.4rem', color: 'rgba(255,255,255,0.35)' }}>
            <span style={{ color: 'rgba(255,255,255,0.2)' }}>&gt;</span> Agente en standby.<br/>
            <span style={{ color: 'rgba(255,255,255,0.2)' }}>&gt;</span> Presiona el botón de encendido para activar.
          </div>
        )}
      </div>

      {/* Acciones rápidas del agente */}
      {onActivate && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <button
            onClick={handleToggle}
            disabled={localStatus === 'working'}
            style={{
              flex: 1,
              padding: '0.45rem 0.75rem',
              borderRadius: '6px',
              border: `1px solid ${color}44`,
              backgroundColor: localStatus === 'working' ? 'rgba(255,255,255,0.03)' : `${color}15`,
              color: localStatus === 'working' ? 'var(--text-secondary)' : 'var(--text-primary)',
              fontSize: '0.78rem',
              fontWeight: '600',
              cursor: localStatus === 'working' ? 'not-allowed' : 'pointer'
            }}
          >
            {localStatus === 'working' ? '⏳ En ejecución...' : '▶ Ejecutar Agente Ahora'}
          </button>

          {lastDeliverable && onOpenDeliverable && (
            <button
              onClick={() => onOpenDeliverable(lastDeliverable)}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: '6px',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                color: '#34d399',
                fontSize: '0.78rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              📄 Ver Entregable
            </button>
          )}
        </div>
      )}

    </div>
  );
};

export default AgentCard;
