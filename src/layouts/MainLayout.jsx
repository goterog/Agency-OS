import React, { useState, useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Compass, Bot, LayoutDashboard, Settings, Calendar } from 'lucide-react';

const MainLayout = () => {
  const [historyDates, setHistoryDates] = useState([]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch('http://localhost:3001/api/properties/history');
        if (res.ok) {
          const data = await res.json();
          // Sort dates descending (newest first)
          data.sort().reverse();
          setHistoryDates(data);
        }
      } catch (err) {
        console.error('Error fetching properties history:', err);
      }
    };
    fetchHistory();
  }, []);

  return (
    <div className="dashboard-container">
      {/* Sidebar Navigation */}
      <aside className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', height: 'calc(100vh - 4rem)', position: 'sticky', top: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Compass size={32} color="var(--accent-gold)" />
          <h2 style={{ lineHeight: '1.2' }}>Agency<br/><span style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>Operating System</span></h2>
        </div>
        
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <NavLink 
            to="/" 
            className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
          >
            <LayoutDashboard size={18} /> Market Intel
          </NavLink>
          
          <NavLink 
            to="/agents" 
            className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
          >
            <Bot size={18} /> Agentes Delegados
          </NavLink>

          <div className="nav-item">
            <Settings size={18} /> Configuración
          </div>
        </nav>

        <div style={{ margin: '0.5rem 0', height: '1px', backgroundColor: 'rgba(255,255,255,0.08)' }} />
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: '1', overflow: 'hidden' }}>
          <p style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', paddingLeft: '1rem' }}>
            Historial de Datos
          </p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', overflowY: 'auto', paddingRight: '0.25rem' }}>
            {historyDates.length > 0 ? (
              historyDates.map(date => (
                <NavLink
                  key={date}
                  to={`/history/${date}`}
                  className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
                  style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                >
                  <Calendar size={14} color="var(--accent-gold)" /> {date}
                </NavLink>
              ))
            ) : (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', paddingLeft: '1rem', fontStyle: 'italic' }}>
                Sin registros
              </p>
            )}
          </div>
        </div>
        
        <div style={{ marginTop: 'auto', padding: '1rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', fontSize: '0.85rem' }}>
          <p style={{ color: 'var(--accent-blue)', fontWeight: 'bold' }}>Agency OS v1.0</p>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Sincronizado</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ width: '100%', minHeight: '100%' }}>
        <Outlet />
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .nav-item {
          padding: 0.75rem 1rem;
          border-radius: 8px;
          color: var(--text-secondary);
          cursor: pointer;
          transition: 0.2s ease;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          text-decoration: none;
          font-weight: 500;
        }
        .nav-item:hover {
          background-color: rgba(255, 255, 255, 0.05);
          color: var(--text-primary);
        }
        .nav-item-active {
          background-color: rgba(255, 255, 255, 0.1);
          color: var(--text-primary);
        }
      `}} />
    </div>
  );
};

export default MainLayout;

