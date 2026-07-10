import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import SummaryCards from '../components/SummaryCards';
import DistributionChart from '../components/DistributionChart';
import MarketGrid from '../components/MarketGrid';

const DataHistory = () => {
  const { date } = useParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [sortBy, setSortBy] = useState('opportunity');
  const [discardedIds, setDiscardedIds] = useState([]);
  const [showAll, setShowAll] = useState(false);

  // Toggle discard
  const handleDiscard = (id) => {
    setDiscardedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Fetch historical data on date change
  useEffect(() => {
    const fetchHistoryData = async () => {
      setLoading(true);
      setError(null);
      // Reset category filter & discarded list
      setSelectedCategory('Todos');
      setDiscardedIds([]);
      setShowAll(false);

      try {
        const res = await fetch(`http://localhost:3001/api/properties/history/${date}`);
        if (!res.ok) {
          throw new Error('No se pudo encontrar el archivo histórico para esta fecha.');
        }
        const data = await res.json();
        setProperties(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    if (date) {
      fetchHistoryData();
    }
  }, [date]);

  // Process data (Category filter)
  let processedData = [...properties];
  if (selectedCategory !== 'Todos') {
    processedData = processedData.filter(p => p.type === selectedCategory);
  }

  // Sort data
  if (sortBy === 'price_asc') {
    processedData.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price_desc') {
    processedData.sort((a, b) => b.price - a.price);
  } else {
    processedData.sort((a, b) => b.opportunity_score - a.opportunity_score);
  }

  // Filtered dataset for KPIs and charts (excl. discarded)
  const activeProperties = processedData.filter(p => !discardedIds.includes(p.id));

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
      <header style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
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
          <h1>Historial de Mercado: {date}</h1>
          <p className="subtitle" style={{ marginTop: '0.25rem' }}>Visualización de datos recopilados en esta fecha por el agente Caza Oportunidades.</p>
        </div>
      </header>

      {/* KPI Cards */}
      <SummaryCards properties={activeProperties} />

      {/* Toolbar for category filtering and sorting */}
      <div className="filter-toolbar">
        <div className="filter-buttons">
          {['Todos', 'Casa', 'Departamento', 'Terreno', 'Comercial'].map(cat => (
            <button
              key={cat}
              className={`filter-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
      <style dangerouslySetInnerHTML={{__html: `
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}} />
    </main>
  );
};

export default DataHistory;
