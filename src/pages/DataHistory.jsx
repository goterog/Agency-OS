import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, AlertCircle, Calendar } from 'lucide-react';
import SummaryCards from '../components/SummaryCards';
import DistributionChart from '../components/DistributionChart';
import MarketGrid from '../components/MarketGrid';

const CATEGORIES = ['Todos', 'Casa', 'Departamento', 'Terreno', 'Comercial'];
const localArchiveModules = import.meta.glob('../data/archive/properties_*.json');

function getLocalArchiveDates() {
  return Object.keys(localArchiveModules)
    .map((filePath) => {
      const match = filePath.match(/properties_(\d{4}-\d{2}-\d{2})\.json$/);
      return match ? match[1] : null;
    })
    .filter(Boolean)
    .sort()
    .reverse();
}

const DataHistory = () => {
  const { date } = useParams();
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [availableDates, setAvailableDates] = useState(() => getLocalArchiveDates());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedOrigin, setSelectedOrigin] = useState('Todos');
  const [selectedOperation, setSelectedOperation] = useState('Todos');
  const [onlyDirectDeal, setOnlyDirectDeal] = useState(false);
  const [sortBy, setSortBy] = useState('opportunity');
  const [discardedIds, setDiscardedIds] = useState([]);
  const [showAll, setShowAll] = useState(false);

  // Toggle discard
  const handleDiscard = (id) => {
    setDiscardedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleToggleCategory = (cat) => {
    setShowAll(false);
    if (cat === 'Todos') {
      setSelectedCategories([]);
      return;
    }
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  // Cargar catálogo de fechas disponibles
  useEffect(() => {
    fetch('http://localhost:3001/api/properties/history')
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setAvailableDates(Array.from(new Set([...data, ...getLocalArchiveDates()])).sort().reverse());
        }
      })
      .catch(() => {
        // Mantener fechas locales
      });
  }, [date]);

  // Fetch historical data on date change (con fallback a archivos locales de src/data/archive/)
  useEffect(() => {
    const fetchHistoryData = async () => {
      setLoading(true);
      setError(null);
      setSelectedCategories([]);
      setSelectedOrigin('Todos');
      setSelectedOperation('Todos');
      setOnlyDirectDeal(false);
      setDiscardedIds([]);
      setShowAll(false);

      try {
        const res = await fetch(`http://localhost:3001/api/properties/history/${date}`);
        if (res.ok) {
          const data = await res.json();
          setProperties(data);
          return;
        }
        throw new Error('Backend no disponible o fecha no encontrada en API');
      } catch (err) {
        const localKey = Object.keys(localArchiveModules).find(k => k.endsWith(`properties_${date}.json`));
        if (localKey) {
          try {
            const mod = await localArchiveModules[localKey]();
            setProperties(mod.default || mod);
            setError(null);
            return;
          } catch {
            setError('No se pudo leer el archivo histórico local para esta fecha.');
          }
        } else {
          setError(err.message === 'Backend no disponible o fecha no encontrada en API'
            ? 'No se pudo encontrar el archivo histórico para esta fecha.'
            : err.message);
        }
      } finally {
        setLoading(false);
      }
    };
    
    if (date) {
      fetchHistoryData();
    }
  }, [date]);

  const categoryCounts = useMemo(() => {
    const counts = { Todos: properties.length, Casa: 0, Departamento: 0, Terreno: 0, Comercial: 0 };
    for (const p of properties) {
      const t = p.type || 'Casa';
      if (counts[t] !== undefined) counts[t]++;
    }
    return counts;
  }, [properties]);

  const processedData = useMemo(() => {
    let list = [...properties];
    if (selectedCategories.length > 0) {
      const selectedLower = selectedCategories.map((c) => c.toLowerCase());
      list = list.filter((p) => selectedLower.includes((p.type || 'Casa').toLowerCase()));
    }
    if (selectedOrigin !== 'Todos') {
      list = list.filter((p) => p.source === selectedOrigin);
    }
    if (selectedOperation !== 'Todos') {
      list = list.filter((p) => (p.operation || 'Renta') === selectedOperation);
    }
    if (onlyDirectDeal) {
      list = list.filter((p) => p.seller_type === 'directo');
    }

    if (sortBy === 'price_asc') {
      list.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else {
      list.sort((a, b) => (b.opportunity_score || 0) - (a.opportunity_score || 0));
    }
    return list;
  }, [properties, selectedCategories, selectedOrigin, selectedOperation, onlyDirectDeal, sortBy]);

  // Filtered dataset for KPIs and charts (excl. discarded)
  const activeProperties = useMemo(
    () => processedData.filter(p => !discardedIds.includes(p.id)),
    [processedData, discardedIds]
  );

  if (loading) {
    return (
      <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <Loader2 className="animate-spin" size={40} color="var(--accent-blue)" />
          <p className="subtitle">Cargando datos históricos del {date}...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', maxWidth: '500px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
          <AlertCircle size={48} color="#ef4444" />
          <div>
            <h3>Error al cargar histórico</h3>
            <p className="subtitle" style={{ marginTop: '0.5rem' }}>{error}</p>
          </div>
          <Link to="/" style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem', 
            background: 'var(--text-primary)', 
            color: 'var(--bg-dark)', 
            border: 'none', 
            padding: '0.75rem 1.5rem', 
            borderRadius: '99px',
            textDecoration: 'none',
            fontWeight: '600'
          }}>
            <ArrowLeft size={16} /> Volver al Overview
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="main-content animate-fade-in">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <Link to="/" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255,255,255,0.05)',
            border: '1px solid var(--border-light)',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            transition: 'var(--transition-fast)'
          }}
          onMouseOver={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
          onMouseOut={(e) => e.target.style.background = 'rgba(255,255,255,0.05)'}>
            <ArrowLeft size={20} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0 }}>Historial de Mercado</h1>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '99px',
                  backgroundColor: 'rgba(251, 191, 36, 0.15)',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  color: 'var(--accent-gold)'
                }}
              >
                <Calendar size={13} /> Fecha Analizada: {date}
              </span>
            </div>
            <p className="subtitle" style={{ marginTop: '0.25rem' }}>Visualización de datos recopilados en esta fecha por el agente Caza Oportunidades.</p>
          </div>
        </div>

        {/* Selector rápido entre fechas analizadas */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Cambiar fecha:</span>
          <select
            className="sort-select"
            aria-label="Cambiar fecha analizada"
            value={date}
            onChange={(e) => {
              const target = e.target.value;
              if (target === 'live') navigate('/');
              else navigate(`/history/${target}`);
            }}
          >
            <option value="live">🟢 Overview Principal</option>
            {availableDates.map((d) => (
              <option key={d} value={d}>
                📅 {d}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* KPI Cards */}
      <SummaryCards properties={activeProperties} />

      {/* Toolbar for category multi-select, origin, operation, direct deal checklist & sorting */}
      <div className="filter-toolbar" style={{ flexWrap: 'wrap', gap: '1rem', marginBottom: 0 }}>
        <div className="filter-buttons" style={{ flexWrap: 'wrap' }}>
          {CATEGORIES.map(cat => {
            const isActive = cat === 'Todos' ? selectedCategories.length === 0 : selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                className={`filter-btn ${isActive ? 'active' : ''}`}
                onClick={() => handleToggleCategory(cat)}
              >
                {cat} ({categoryCounts[cat] ?? 0})
              </button>
            );
          })}
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Origen:</span>
            <select
              aria-label="Filtrar por origen"
              className="sort-select"
              value={selectedOrigin}
              onChange={(e) => {
                setSelectedOrigin(e.target.value);
                setShowAll(false);
              }}
            >
              <option value="Todos">Todos los orígenes</option>
              <option value="Facebook Marketplace">📘 Facebook Marketplace</option>
              <option value="Mercado Libre">📦 Mercado Libre</option>
              <option value="Lamudi">🏢 Lamudi</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Trato:</span>
            <select
              aria-label="Filtrar por tipo de trato"
              className="sort-select"
              value={selectedOperation}
              onChange={(e) => {
                setSelectedOperation(e.target.value);
                setShowAll(false);
              }}
            >
              <option value="Todos">Renta y Venta</option>
              <option value="Renta">🏠 Solo Renta</option>
              <option value="Venta">🔑 Solo Venta</option>
            </select>
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              border: onlyDirectDeal ? '1px solid rgba(16, 185, 129, 0.5)' : '1px solid var(--border-light)',
              backgroundColor: onlyDirectDeal ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 255, 255, 0.03)',
              color: onlyDirectDeal ? '#34d399' : 'var(--text-primary)',
              fontSize: '0.84rem',
              fontWeight: onlyDirectDeal ? '600' : '500',
              cursor: 'pointer',
              userSelect: 'none',
              transition: 'all 0.2s ease'
            }}
          >
            <input
              type="checkbox"
              checked={onlyDirectDeal}
              onChange={(e) => {
                setOnlyDirectDeal(e.target.checked);
                setShowAll(false);
              }}
              style={{ accentColor: '#10b981', width: '15px', height: '15px', cursor: 'pointer' }}
            />
            <span>🤝 Trato Directo</span>
          </label>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Ordenar por:</span>
            <select 
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="opportunity">Mayor Score Oportunidad</option>
              <option value="price_asc">Precio: Menor a Mayor</option>
              <option value="price_desc">Precio: Mayor a Menor</option>
            </select>
          </div>
        </div>
      </div>
      
      <div className="grid-bisection">
        {/* Scatter Chart (only active properties) */}
        <DistributionChart properties={activeProperties} />
        
        {/* Market Grid */}
        <MarketGrid 
          properties={processedData} 
          discardedIds={discardedIds} 
          onDiscard={handleDiscard}
          showAll={showAll}
          setShowAll={setShowAll}
        />
      </div>
      
      {/* Styles for Spinner */}
      <style>{`
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </main>
  );
};

export default DataHistory;
