import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Compass, Bot, LayoutDashboard } from 'lucide-react';

const MainLayout = () => {
  return (
    <div className="dashboard-container">
      {/* Top Header Navigation */}
      <header
        className="glass-panel"
        style={{
          position: 'sticky',
          top: '1rem',
          zIndex: 50,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0.85rem 1.5rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Compass size={28} color="var(--accent-gold)" />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', lineHeight: 1.2 }}>Agency</h2>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 500 }}>
              Operating System
            </span>
          </div>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => `top-nav-item ${isActive ? 'top-nav-item-active' : ''}`}
          >
            <LayoutDashboard size={17} /> Market Intel
          </NavLink>

          <NavLink
            to="/agents"
            className={({ isActive }) => `top-nav-item ${isActive ? 'top-nav-item-active' : ''}`}
          >
            <Bot size={17} /> Agentes Delegados
          </NavLink>
        </nav>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.4rem 0.85rem',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.25)',
            borderRadius: '99px',
            fontSize: '0.78rem'
          }}
        >
          <span style={{ color: 'var(--accent-blue)', fontWeight: '700' }}>Agency OS v1.0</span>
          <span style={{ color: 'var(--text-secondary)' }}>· Sincronizado</span>
        </div>
      </header>

      {/* Main Content Area */}
      <div style={{ width: '100%', minHeight: '100%' }}>
        <Outlet />
      </div>

      <style>{`
        .top-nav-item {
          padding: 0.5rem 1rem;
          border-radius: 99px;
          color: var(--text-secondary);
          cursor: pointer;
          transition: 0.2s ease;
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          text-decoration: none;
          font-weight: 500;
          font-size: 0.9rem;
          border: 1px solid transparent;
        }
        .top-nav-item:hover {
          background-color: rgba(255, 255, 255, 0.06);
          color: var(--text-primary);
        }
        .top-nav-item-active {
          background-color: rgba(59, 130, 246, 0.16);
          border-color: rgba(59, 130, 246, 0.35);
          color: var(--text-primary);
          font-weight: 600;
        }
      `}</style>
    </div>
  );
};

export default MainLayout;
