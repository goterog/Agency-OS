import React, { useState, useEffect, useRef } from 'react';
import AgentCard from '../components/AgentCard';
import {
  Search,
  MessageSquare,
  FileText,
  BarChart3,
  Cpu,
  KeyRound,
  Play,
  Zap,
  Copy,
  Check,
  Trash2,
  FolderOpen,
  ExternalLink,
  ArrowRight,
  X
} from 'lucide-react';

const API_BASE = 'http://localhost:3001/api';

const iconMap = {
  Search,
  BarChart3,
  FileText,
  MessageSquare
};

const agentColors = {
  Sistema: 'var(--accent-gold)',
  Orquestador: '#f43f5e',
  'Caza oportunidades': '#3b82f6',
  'Analista de Mercado': '#fbbf24',
  'Legal & Fichas': '#a855f7',
  Comunicación: '#10b981'
};

const AgentsManager = () => {
  const [agents, setAgents] = useState([]);
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [fbStatus, setFbStatus] = useState({ connected: false, loginWindowOpen: false });
  const [logs, setLogs] = useState([]);
  const [outbox, setOutbox] = useState([]);
  const [selectedDeliverable, setSelectedDeliverable] = useState(null);
  const [deliverableContent, setDeliverableContent] = useState('');
  const [copied, setCopied] = useState(false);
  const [logFilter, setLogFilter] = useState('Todos');
  const [autoScroll, setAutoScroll] = useState(true);
  const [loading, setLoading] = useState(true);
  const [showFbModal, setShowFbModal] = useState(false);
  const [fbModalTab, setFbModalTab] = useState('firefox');
  const [cUserInput, setCUserInput] = useState('');
  const [xsInput, setXsInput] = useState('');
  const [rawCookiesInput, setRawCookiesInput] = useState('');
  const [fbModalError, setFbModalError] = useState('');
  const [fbModalSuccess, setFbModalSuccess] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);

  // Referencia exclusiva al contenedor interno de la consola (evita que window salte hacia arriba)
  const logsContainerRef = useRef(null);
  const lastLogIdRef = useRef(0);

  const fetchAgentsAndLogs = async () => {
    try {
      const [agentsRes, logsRes, outboxRes] = await Promise.all([
        fetch(`${API_BASE}/agents`),
        fetch(`${API_BASE}/agents/logs`),
        fetch(`${API_BASE}/outbox`)
      ]);
      if (agentsRes.ok && logsRes.ok) {
        const agentsPayload = await agentsRes.json();
        const logsData = await logsRes.json();
        const list = Array.isArray(agentsPayload) ? agentsPayload : agentsPayload.agents || [];
        setAgents(list);
        setPipelineRunning(Boolean(agentsPayload.pipelineRunning));
        if (agentsPayload.fbStatus) {
          setFbStatus(agentsPayload.fbStatus);
        }
        setLogs(logsData);
      }
      if (outboxRes.ok) {
        const outboxData = await outboxRes.json();
        setOutbox(outboxData);
      }
    } catch (error) {
      console.error('Error fetching backend data:', error);
    } finally {
      setLoading(false);
    }
  };

  const openDeliverable = async (filename) => {
    if (!filename) return;
    try {
      const res = await fetch(`${API_BASE}/outbox/${encodeURIComponent(filename)}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedDeliverable(filename);
        setDeliverableContent(data.content || '');
      }
    } catch (err) {
      console.error('Error opening deliverable:', err);
    }
  };

  // Carga inicial
  useEffect(() => {
    fetchAgentsAndLogs();
  }, []);

  // Seleccionar automáticamente el primer entregable cuando aparezca en Outbox
  useEffect(() => {
    if (!selectedDeliverable && outbox.length > 0) {
      openDeliverable(outbox[0].filename);
    }
  }, [outbox, selectedDeliverable]);

  // Polling dinámico: 1.5s cuando algún agente o el pipeline está trabajando, 4s en reposo
  const isAnyAgentWorking = pipelineRunning || agents.some(a => a.status === 'working');
  useEffect(() => {
    const intervalTime = isAnyAgentWorking ? 1500 : 4000;
    const timer = setInterval(() => {
      fetchAgentsAndLogs();
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isAnyAgentWorking]);

  // Auto-scroll INTERNO de la consola solo cuando llegan nuevos logs (NUNCA usa scrollIntoView en window)
  useEffect(() => {
    const newestId = logs.length > 0 ? logs[logs.length - 1].id || logs.length : 0;
    if (autoScroll && newestId !== lastLogIdRef.current && logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
    lastLogIdRef.current = newestId;
  }, [logs, autoScroll]);

  const handleActivateAgent = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/agents/${id}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success) {
        fetchAgentsAndLogs();
      } else {
        alert(`No se pudo activar el agente: ${data.error}`);
      }
    } catch (error) {
      console.error('Error activating agent:', error);
    }
  };

  const handleRunPipeline = async (skipScraper = false) => {
    try {
      const res = await fetch(`${API_BASE}/agents/pipeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skipScraper })
      });
      const data = await res.json();
      if (data.success) {
        fetchAgentsAndLogs();
      } else {
        alert(data.error || 'El pipeline ya está en ejecución.');
      }
    } catch (error) {
      console.error('Error starting pipeline:', error);
    }
  };

  const handleClearLogs = async () => {
    try {
      await fetch(`${API_BASE}/agents/logs/clear`, { method: 'POST' });
      fetchAgentsAndLogs();
    } catch (error) {
      console.error('Error clearing logs:', error);
    }
  };

  const handleFbSetup = async () => {
    setFbModalError('');
    setFbModalSuccess('');
    try {
      const res = await fetch(`${API_BASE}/agents/fb-setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success) {
        setFbModalSuccess('Navegador lanzado. Revisa tu barra de tareas o los logs abajo.');
        fetchAgentsAndLogs();
      } else {
        setFbModalError(data.error || 'No se pudo abrir la ventana del navegador.');
      }
    } catch (error) {
      console.error('Error launching FB setup:', error);
      setFbModalError('No se pudo conectar con el servidor backend en puerto 3001.');
    }
  };

  const handleFbClose = async () => {
    setFbModalError('');
    setFbModalSuccess('');
    try {
      const res = await fetch(`${API_BASE}/agents/fb-close`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success) {
        if (data.fbStatus) setFbStatus(data.fbStatus);
        setFbModalSuccess('Ventana cerrada y perfil liberado.');
        fetchAgentsAndLogs();
      }
    } catch (error) {
      console.error('Error closing FB window:', error);
      setFbModalError('Error al cerrar la ventana de Facebook.');
    }
  };

  const handleSaveFbCookies = async (e) => {
    e.preventDefault();
    setFbModalError('');
    setFbModalSuccess('');
    setFbSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/agents/fb-cookies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          c_user: cUserInput,
          xs: xsInput,
          rawInput: rawCookiesInput
        })
      });
      const data = await res.json();
      if (data.success) {
        if (data.fbStatus) setFbStatus(data.fbStatus);
        setFbModalSuccess('✅ Cuenta vinculada correctamente. Ya puedes ejecutar Caza oportunidades.');
        setCUserInput('');
        setXsInput('');
        setRawCookiesInput('');
        fetchAgentsAndLogs();
      } else {
        setFbModalError(data.error || 'Cookies inválidas.');
      }
    } catch (error) {
      console.error('Error saving FB cookies:', error);
      setFbModalError('No se pudo conectar con el servidor backend.');
    } finally {
      setFbSubmitting(false);
    }
  };

  const handleCopyContent = async () => {
    if (!deliverableContent) return;
    await navigator.clipboard.writeText(deliverableContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredLogs = logFilter === 'Todos'
    ? logs
    : logs.filter(l => l.agent === logFilter);

  return (
    <main className="main-content" style={{ animation: 'fadeIn 0.4s ease' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Cpu color="var(--accent-blue)" /> Centro de Control: Agentes Colaborativos
          </h1>
          <p className="subtitle" style={{ marginTop: '0.25rem' }}>
            Orquesta tus agentes locales de IA: recolección multicapa, valuación zonal, contratos y boletines de WhatsApp.
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              setFbModalError('');
              setFbModalSuccess('');
              setShowFbModal(true);
            }}
            title={
              fbStatus.loginWindowOpen
                ? 'Ventana de inicio de sesión abierta. Completa el login en Chrome/Edge y ciérrala al terminar.'
                : fbStatus.connected
                ? 'Sesión de Facebook Marketplace conectada. Haz clic si deseas re-autenticar o cambiar de cuenta.'
                : 'Abre una ventana persistente para iniciar sesión 1 vez en Facebook Marketplace'
            }
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: fbStatus.loginWindowOpen
                ? '1px solid rgba(251, 191, 36, 0.45)'
                : fbStatus.connected
                ? '1px solid rgba(16, 185, 129, 0.45)'
                : '1px solid rgba(59, 130, 246, 0.35)',
              backgroundColor: fbStatus.loginWindowOpen
                ? 'rgba(251, 191, 36, 0.14)'
                : fbStatus.connected
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(59, 130, 246, 0.12)',
              color: fbStatus.loginWindowOpen
                ? '#fcd34d'
                : fbStatus.connected
                ? '#34d399'
                : '#93c5fd',
              fontSize: '0.82rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            <KeyRound size={15} />
            {fbStatus.loginWindowOpen
              ? '🟡 Ventana de Login Abierta...'
              : fbStatus.connected
              ? '🟢 FB Marketplace Conectado'
              : 'Conectar Sesión FB Marketplace'}
          </button>

          <div className="glass-panel" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              backgroundColor: loading ? 'var(--accent-gold)' : 'var(--accent-neon)', 
              boxShadow: loading ? '0 0 8px var(--accent-gold)' : '0 0 8px var(--accent-neon)' 
            }} />
            <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>
              {loading ? 'Sincronizando...' : isAnyAgentWorking ? 'Agentes en Ejecución' : 'Sistema Operativo Online'}
            </span>
          </div>
        </div>
      </header>

      {/* Barra de Orquestación Colaborativa (Pipeline Multi-Agente) */}
      <div
        className="glass-panel"
        style={{
          padding: '1.25rem 1.5rem',
          border: '1px solid rgba(59, 130, 246, 0.25)',
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(16, 185, 129, 0.05) 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '700', fontSize: '0.95rem' }}>
            <span>Flujo Multi-Agente Encadenado (Handoff Automático)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <span style={{ color: '#60a5fa', fontWeight: '600' }}>1. Caza oportunidades</span>
            <ArrowRight size={13} />
            <span style={{ color: '#fbbf24', fontWeight: '600' }}>2. Analista de Mercado</span>
            <ArrowRight size={13} />
            <span style={{ color: '#c084fc', fontWeight: '600' }}>3. Legal & Fichas</span>
            <ArrowRight size={13} />
            <span style={{ color: '#34d399', fontWeight: '600' }}>4. Comunicación</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => handleRunPipeline(true)}
            disabled={isAnyAgentWorking}
            title="Ejecuta en cadena Analista de Mercado ➔ Legal & Fichas ➔ Comunicación sobre el inventario actual (~2 seg)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1.1rem',
              borderRadius: '8px',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              backgroundColor: 'rgba(16, 185, 129, 0.15)',
              color: '#34d399',
              fontWeight: '600',
              fontSize: '0.85rem',
              cursor: isAnyAgentWorking ? 'not-allowed' : 'pointer',
              opacity: isAnyAgentWorking ? 0.6 : 1
            }}
          >
            <Zap size={16} /> Pipeline Rápido (Análisis + Legal + WhatsApp)
          </button>

          <button
            onClick={() => handleRunPipeline(false)}
            disabled={isAnyAgentWorking}
            title="Ejecuta los 4 agentes desde cero incluyendo el scraping web multicapa"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1.2rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--accent-blue)',
              color: '#ffffff',
              fontWeight: '600',
              fontSize: '0.85rem',
              cursor: isAnyAgentWorking ? 'not-allowed' : 'pointer',
              opacity: isAnyAgentWorking ? 0.6 : 1
            }}
          >
            <Play size={16} /> Ejecutar Flujo Completo (4 Agentes)
          </button>
        </div>
      </div>

      {/* Agents Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
        {agents.length > 0 ? (
          agents.map((agent) => (
            <AgentCard 
              key={agent.id}
              name={agent.name} 
              role={agent.role}
              icon={iconMap[agent.iconName] || FileText}
              color={agent.color}
              status={agent.status}
              version={agent.version}
              currentTask={agent.currentTask}
              lastRunAt={agent.lastRunAt}
              lastDurationSec={agent.lastDurationSec}
              metrics={agent.metrics}
              recentLogs={agent.recentLogs}
              lastDeliverable={agent.lastDeliverable}
              onActivate={() => handleActivateAgent(agent.id)}
              onOpenDeliverable={(filename) => openDeliverable(filename)}
            />
          ))
        ) : (
          <div className="glass-panel" style={{ padding: '2rem', gridColumn: '1 / -1', textAlign: 'center' }}>
            <p className="subtitle">Esperando conexión con el servidor backend (puerto 3001)...</p>
          </div>
        )}
      </div>

      {/* Sección Inferior Dividida: Terminal de Logs en Vivo + Bandeja de Entregables (Outbox) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1.5rem', marginTop: '0.5rem' }}>
        
        {/* Terminal de Logs Central */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>Terminal de Eventos en Tiempo Real ({filteredLogs.length})</h3>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                className="sort-select"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem' }}
                value={logFilter}
                onChange={(e) => setLogFilter(e.target.value)}
              >
                <option value="Todos">Todos los agentes</option>
                <option value="Orquestador">Orquestador</option>
                <option value="Caza oportunidades">Caza oportunidades</option>
                <option value="Analista de Mercado">Analista de Mercado</option>
                <option value="Legal & Fichas">Legal & Fichas</option>
                <option value="Comunicación">Comunicación</option>
              </select>

              <button
                onClick={() => setAutoScroll(!autoScroll)}
                style={{
                  padding: '0.3rem 0.6rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-light)',
                  backgroundColor: autoScroll ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.04)',
                  color: autoScroll ? '#34d399' : 'var(--text-secondary)',
                  fontSize: '0.75rem',
                  cursor: 'pointer'
                }}
              >
                {autoScroll ? 'Auto-scroll: ON' : 'Auto-scroll: OFF'}
              </button>

              <button
                onClick={handleClearLogs}
                title="Limpiar bitácora"
                style={{
                  padding: '0.3rem 0.5rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-light)',
                  backgroundColor: 'rgba(255,255,255,0.04)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          <div
            ref={logsContainerRef}
            style={{ 
              backgroundColor: '#0b0c10', 
              padding: '1rem', 
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.06)',
              fontFamily: 'monospace',
              color: 'var(--text-secondary)',
              height: '320px',
              overflowY: 'auto',
              fontSize: '0.84rem',
              lineHeight: '1.5'
            }}
          >
            {filteredLogs.map((log, index) => {
              const color = agentColors[log.agent] || 'var(--text-secondary)';
              const isHandoff = log.text?.includes('[HANDOFF]');
              return (
                <div
                  key={log.id || index}
                  style={{
                    margin: '0.3rem 0',
                    padding: isHandoff ? '0.25rem 0.5rem' : '0',
                    borderRadius: '4px',
                    backgroundColor: isHandoff ? 'rgba(244, 63, 94, 0.12)' : 'transparent',
                    borderLeft: isHandoff ? '2px solid #f43f5e' : 'none'
                  }}
                >
                  <span style={{ opacity: 0.55 }}>[{log.timestamp}]</span>{' '}
                  <span style={{ color, fontWeight: '600' }}>[{log.agent}]</span>{' '}
                  <span style={{ color: isHandoff ? '#fda4af' : 'var(--text-primary)' }}>{log.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bandeja de Entregables Reales (Outbox) */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FolderOpen size={18} color="var(--accent-gold)" /> Bandeja de Entregables (`server/outbox/`)
            </h3>
            {selectedDeliverable && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={handleCopyContent}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    border: '1px solid rgba(59, 130, 246, 0.35)',
                    backgroundColor: 'rgba(59, 130, 246, 0.15)',
                    color: '#93c5fd',
                    fontSize: '0.78rem',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? '¡Copiado!' : 'Copiar Entregable'}
                </button>

                {selectedDeliverable.endsWith('.txt') && deliverableContent && (
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(deliverableContent)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                      backgroundColor: 'rgba(16, 185, 129, 0.15)',
                      color: '#34d399',
                      fontSize: '0.78rem',
                      fontWeight: '600',
                      textDecoration: 'none'
                    }}
                  >
                    Enviar por WhatsApp Web <ExternalLink size={13} />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Pestañas de archivos generados */}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {outbox.length > 0 ? (
              outbox.map((item) => {
                const isSelected = selectedDeliverable === item.filename;
                return (
                  <button
                    key={item.filename}
                    onClick={() => openDeliverable(item.filename)}
                    style={{
                      padding: '0.4rem 0.75rem',
                      borderRadius: '6px',
                      border: isSelected ? '1px solid var(--accent-gold)' : '1px solid var(--border-light)',
                      backgroundColor: isSelected ? 'rgba(251, 191, 36, 0.15)' : 'rgba(255,255,255,0.03)',
                      color: isSelected ? 'var(--accent-gold)' : 'var(--text-secondary)',
                      fontSize: '0.78rem',
                      fontWeight: isSelected ? '600' : '400',
                      cursor: 'pointer'
                    }}
                  >
                    {item.agentName}: {item.filename}
                  </button>
                );
              })
            ) : (
              <p className="subtitle" style={{ fontSize: '0.82rem' }}>
                Aún no hay entregables generados. Pulsa <strong>"Pipeline Rápido"</strong> o activa un agente para generar informes, contratos y boletines.
              </p>
            )}
          </div>

          {/* Visor del entregable seleccionado */}
          <pre
            style={{
              backgroundColor: '#0b0c10',
              padding: '1rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.06)',
              color: 'var(--text-primary)',
              fontFamily: 'monospace',
              fontSize: '0.8rem',
              lineHeight: '1.5',
              height: '265px',
              overflowY: 'auto',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              margin: 0
            }}
          >
            {deliverableContent || 'Selecciona o genera un entregable para inspeccionar su contenido aquí...'}
          </pre>
        </div>

      </div>

      {/* Modal de Conexión de Facebook Marketplace (Firefox Cookies o Navegador Independiente) */}
      {showFbModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(5, 7, 12, 0.78)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '580px',
              padding: '1.75rem',
              border: '1px solid rgba(59, 130, 246, 0.35)',
              backgroundColor: '#11131a',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.1rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <KeyRound size={18} color="var(--accent-blue)" /> Conectar Facebook Marketplace
              </h3>
              <button
                onClick={() => setShowFbModal(false)}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-light)',
                  borderRadius: '6px',
                  color: 'var(--text-secondary)',
                  padding: '0.3rem',
                  cursor: 'pointer',
                  display: 'flex'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {fbStatus.connected && (
              <div
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: '#34d399',
                  fontSize: '0.82rem'
                }}
              >
                🟢 Sesión activa conectada (Usuario ID: <strong>{fbStatus.userId}</strong>
                {fbStatus.method ? ` · vía ${fbStatus.method}` : ''}). Puedes reemplazarla abajo si lo deseas.
              </div>
            )}

            {/* Selector de pestaña */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setFbModalTab('firefox')}
                style={{
                  flex: 1,
                  padding: '0.55rem 0.75rem',
                  borderRadius: '8px',
                  border: fbModalTab === 'firefox' ? '1px solid var(--accent-blue)' : '1px solid var(--border-light)',
                  backgroundColor: fbModalTab === 'firefox' ? 'rgba(59, 130, 246, 0.18)' : 'rgba(255,255,255,0.03)',
                  color: fbModalTab === 'firefox' ? '#93c5fd' : 'var(--text-secondary)',
                  fontWeight: '600',
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                🦊 Vincular desde Firefox (Recomendado)
              </button>
              <button
                type="button"
                onClick={() => setFbModalTab('browser')}
                style={{
                  flex: 1,
                  padding: '0.55rem 0.75rem',
                  borderRadius: '8px',
                  border: fbModalTab === 'browser' ? '1px solid var(--accent-blue)' : '1px solid var(--border-light)',
                  backgroundColor: fbModalTab === 'browser' ? 'rgba(59, 130, 246, 0.18)' : 'rgba(255,255,255,0.03)',
                  color: fbModalTab === 'browser' ? '#93c5fd' : 'var(--text-secondary)',
                  fontWeight: '600',
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                🖥️ Ventana Chrome/Edge
              </button>
            </div>

            {fbModalTab === 'firefox' ? (
              <form onSubmit={handleSaveFbCookies} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div
                  style={{
                    padding: '0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--border-light)',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                    lineHeight: '1.5'
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>No necesitas abrir Chrome:</strong> usa tu sesión actual de Firefox en 3 pasos:
                  <ol style={{ margin: '0.4rem 0 0 1.2rem', padding: 0 }}>
                    <li>Abre <strong>facebook.com</strong> en otra pestaña de Firefox (con tu cuenta iniciada).</li>
                    <li>Presiona <kbd>Shift</kbd> + <kbd>F9</kbd> (o <kbd>F12</kbd> → <strong>Almacenamiento</strong> → <strong>Cookies</strong> → <code>https://www.facebook.com</code>).</li>
                    <li>Copia el valor de <code>c_user</code> y <code>xs</code> y pégalos aquí (o pega un JSON de <em>Cookie-Editor</em>).</li>
                  </ol>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                      Cookie <code>c_user</code> (ID numérico)
                    </label>
                    <input
                      type="text"
                      value={cUserInput}
                      onChange={(e) => setCUserInput(e.target.value)}
                      placeholder="Ej. 1000123456789"
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border-light)',
                        backgroundColor: '#0b0c10',
                        color: 'var(--text-primary)',
                        fontFamily: 'monospace',
                        fontSize: '0.82rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                      Cookie <code>xs</code> (Token de sesión)
                    </label>
                    <input
                      type="password"
                      value={xsInput}
                      onChange={(e) => setXsInput(e.target.value)}
                      placeholder="Ej. 45%3A..."
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border-light)',
                        backgroundColor: '#0b0c10',
                        color: 'var(--text-primary)',
                        fontFamily: 'monospace',
                        fontSize: '0.82rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                    Opcional: pegar JSON de Cookie-Editor / cadena <code>c_user=...; xs=...</code>
                  </label>
                  <textarea
                    rows={3}
                    value={rawCookiesInput}
                    onChange={(e) => setRawCookiesInput(e.target.value)}
                    placeholder='[{"name":"c_user","value":"..."},{"name":"xs","value":"..."}]'
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '6px',
                      border: '1px solid var(--border-light)',
                      backgroundColor: '#0b0c10',
                      color: 'var(--text-primary)',
                      fontFamily: 'monospace',
                      fontSize: '0.78rem',
                      resize: 'vertical',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={fbSubmitting}
                  style={{
                    padding: '0.65rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--accent-blue)',
                    color: '#ffffff',
                    fontWeight: '600',
                    fontSize: '0.85rem',
                    cursor: fbSubmitting ? 'not-allowed' : 'pointer',
                    opacity: fbSubmitting ? 0.7 : 1
                  }}
                >
                  {fbSubmitting ? 'Guardando...' : 'Guardar y Conectar Cuenta'}
                </button>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div
                  style={{
                    padding: '0.85rem',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(251, 191, 36, 0.08)',
                    border: '1px solid rgba(251, 191, 36, 0.25)',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                    lineHeight: '1.5'
                  }}
                >
                  Esta opción abre un navegador aislado (Chrome/Edge) para guardar una sesión independiente de tu Firefox.
                  <br />
                  <strong>Nota importante:</strong> la ventana solo será visible en tu pantalla si arrancaste el servidor desde tu propia terminal (<code>npm run dev</code> o <code>npm run fb:setup</code>). Si el servidor está corriendo oculto en segundo plano, usa la pestaña <strong>Vincular desde Firefox</strong>.
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleFbSetup}
                    style={{
                      flex: 1,
                      padding: '0.65rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: 'var(--accent-blue)',
                      color: '#ffffff',
                      fontWeight: '600',
                      fontSize: '0.84rem',
                      cursor: 'pointer'
                    }}
                  >
                    Abrir Ventana de Login (Chrome/Edge)
                  </button>

                  <button
                    type="button"
                    onClick={handleFbClose}
                    style={{
                      padding: '0.65rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(239, 68, 68, 0.4)',
                      backgroundColor: 'rgba(239, 68, 68, 0.14)',
                      color: '#fca5a5',
                      fontWeight: '600',
                      fontSize: '0.84rem',
                      cursor: 'pointer'
                    }}
                  >
                    Cerrar / Reiniciar Ventana
                  </button>
                </div>
              </div>
            )}

            {fbModalError && (
              <div style={{ color: '#f87171', fontSize: '0.82rem', padding: '0.5rem 0.75rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
                ⚠️ {fbModalError}
              </div>
            )}
            {fbModalSuccess && (
              <div style={{ color: '#34d399', fontSize: '0.82rem', padding: '0.5rem 0.75rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: '6px' }}>
                {fbModalSuccess}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
};

export default AgentsManager;
