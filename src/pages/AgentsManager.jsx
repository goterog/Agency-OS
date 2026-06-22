import React from 'react';
import AgentCard from '../components/AgentCard';
import { Search, MessageSquare, FileText, Cpu } from 'lucide-react';

const AgentsManager = () => {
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
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent-neon)', boxShadow: '0 0 8px var(--accent-neon)' }} />
            <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>Sistema Operativo Online</span>
          </div>
        </div>
      </header>

      {/* Agents Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
        
        <AgentCard 
          name="Hunter AE-1" 
          role="Web Scraper & Market Analyst"
          icon={Search}
          color="#3b82f6" // blue
          initialStatus="working"
        />

        <AgentCard 
          name="Comms Lead-Bot" 
          role="WhatsApp & Lead Qualifier"
          icon={MessageSquare}
          color="#10b981" // neon green
          initialStatus="idle"
        />

        <AgentCard 
          name="Legal Drafter" 
          role="Generador de Contratos PDF"
          icon={FileText}
          color="#fbbf24" // gold
          initialStatus="offline"
        />

      </div>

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
          height: '200px',
          overflowY: 'auto'
        }}>
          <p>[10:42:01] <span style={{ color: '#3b82f6' }}>[Hunter AE-1]</span> Scrapeo completado: 6 propiedades extraídas. properties.json actualizado.</p>
          <p>[10:48:15] <span style={{ color: 'var(--accent-gold)' }}>[Sistema]</span> Actualización de UI requerida. Inyectando componentes...</p>
          <p>[11:00:22] <span style={{ color: '#ef4444' }}>[Legal Drafter]</span> Módulo puesto en modo offline por el director.</p>
          <p>[11:05:00] <span style={{ color: '#10b981' }}>[Comms Lead-Bot]</span> Esperando webhook de Twilio/WhatsApp...</p>
        </div>
      </div>
    </main>
  );
};

export default AgentsManager;
