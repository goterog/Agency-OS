import React, { useState, useEffect, useRef } from 'react';
import AgentCard from '../components/AgentCard';
import { Search, MessageSquare, FileText, Cpu } from 'lucide-react';

const API_BASE = 'http://localhost:3001/api';

const iconMap = {
  Search,
  MessageSquare,
  FileText
};

const AgentsManager = () => {
  const [agents, setAgents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const logsEndRef = useRef(null);

  const fetchAgentsAndLogs = async () => {
    try {
      const [agentsRes, logsRes] = await Promise.all([
        fetch(`${API_BASE}/agents`),
        fetch(`${API_BASE}/agents/logs`)
      ]);
      if (agentsRes.ok && logsRes.ok) {
        const agentsData = await agentsRes.json();
        const logsData = await logsRes.json();
        setAgents(agentsData);
        setLogs(logsData);
      }
    } catch (error) {
      console.error('Error fetching backend data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Carga inicial
  useEffect(() => {
    fetchAgentsAndLogs();
  }, []);

  // Polling dinámico si hay agentes trabajando
  useEffect(() => {
    const isAnyAgentWorking = agents.some(a => a.status === 'working');
    const intervalTime = isAnyAgentWorking ? 2000 : 5000;

    const timer = setInterval(() => {
      fetchAgentsAndLogs();
    }, intervalTime);

    return () => clearInterval(timer);
  }, [agents]);

  // Scroll automático en logs
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const handleActivateAgent = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/agents/${id}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success) {
        // Refrescar inmediatamente
        fetchAgentsAndLogs();
      } else {
        alert(`No se pudo activar el agente: ${data.error}`);
      }
    } catch (error) {
      console.error('Error activating agent:', error);
    }
  };

  return (
    <main className="main-content" style={{ animation: 'fadeIn 0.4s ease' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Cpu color="var(--accent-blue)" /> Centro de Control: Agentes
          </h1>
          <p className="subtitle" style={{ marginTop: '0.25rem' }}>
            Gestiona la IA delegada de tu Agencia. Enciende, apaga o audita sus flujos de trabajo.
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="glass-panel" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              backgroundColor: loading ? 'var(--accent-gold)' : 'var(--accent-neon)', 
              boxShadow: loading ? '0 0 8px var(--accent-gold)' : '0 0 8px var(--accent-neon)' 
            }} />
            <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>
              {loading ? 'Sincronizando...' : 'Sistema Operativo Online'}
            </span>
          </div>
        </div>
      </header>

      {/* Agents Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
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
              onActivate={() => handleActivateAgent(agent.id)}
            />
          ))
        ) : (
          <div className="glass-panel" style={{ padding: '2rem', gridColumn: '1 / -1', textAlign: 'center' }}>
            <p className="subtitle">Esperando conexión con el servidor backend (puerto 3001)...</p>
          </div>
        )}
      </div>

      {/* Terminal de Logs */}
      <div className="glass-panel" style={{ marginTop: '2rem', padding: '1.5rem' }}>
        <h3>Logs del Sistema Central</h3>
        <div style={{ 
          marginTop: '1rem', 
          backgroundColor: '#0f1115', 
          padding: '1rem', 
          borderRadius: '8px',
          border: '1px solid rgba(255,255,255,0.05)',
          fontFamily: 'monospace',
          color: 'var(--text-secondary)',
          height: '220px',
          overflowY: 'auto',
          fontSize: '0.9rem'
        }}>
          {logs.map((log, index) => {
            let color = 'var(--text-secondary)';
            if (log.agent === 'Caza oportunidades') color = '#3b82f6';
            else if (log.agent === 'Comunicación') color = '#10b981';
            else if (log.agent === 'Sistema') color = 'var(--accent-gold)';
            
            return (
              <p key={index} style={{ margin: '0.25rem 0' }}>
                [{log.timestamp}] <span style={{ color }}>[{log.agent}]</span> {log.text}
              </p>
            );
          })}
          <div ref={logsEndRef} />
        </div>
      </div>
    </main>
  );
};

export default AgentsManager;
