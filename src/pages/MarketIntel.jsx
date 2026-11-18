import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Calendar, Layers, Check } from 'lucide-react';
import SummaryCards from '../components/SummaryCards';
import DistributionChart from '../components/DistributionChart';
import MarketGrid from '../components/MarketGrid';
import propertiesData from '../data/properties.json';

const CATEGORIES = ['Todos', 'Casa', 'Departamento', 'Terreno', 'Comercial'];
const localArchiveModules = import.meta.glob('../data/archive/properties_*.json', { eager: true });

function isTestEnvironment() {
  return typeof process !== 'undefined' && (process.env.NODE_ENV === 'test' || process.env.VITEST);
}

function buildInitialDatasets() {
  if (isTestEnvironment()) return {};
  const map = {};
  for (const [filePath, mod] of Object.entries(localArchiveModules)) {
    const match = filePath.match(/properties_(\d{4}-\d{2}-\d{2})\.json$/);
    if (match) {
      map[match[1]] = mod.default || mod;
    }
  }
  return map;
}

function getSortedDates(map) {
  return Object.keys(map).sort().reverse();
}

function getDedupeKey(prop) {
  const link = prop.link || '';
  const mlMatch = link.match(/(MLM-?\d+)/i);
  if (mlMatch) return `ml:${mlMatch[1].toUpperCase().replace('-', '')}`;
  const fbMatch = link.match(/\/marketplace\/item\/(\d+)/i);
  if (fbMatch) return `fb:${fbMatch[1]}`;
  if (link) return `url:${link.split('#')[0].split('?')[0].toLowerCase()}`;
  const normTitle = (prop.title || '').toLowerCase().replace(/[^a-z0-9áéíóúñ]/g, '').slice(0, 28);
  return `fp:${prop.operation || 'Renta'}-${prop.type || 'Casa'}-${prop.price}-${normTitle}`;
}

function mergeDatasetsForDates(datesToMerge, datasetsByDate) {
  if (!datesToMerge || datesToMerge.length === 0) return [];
  if (datesToMerge.length === 1) {
    return datasetsByDate[datesToMerge[0]] || [];
  }

  const sortedNewestFirst = [...datesToMerge].sort().reverse();
  const seen = new Set();
  const merged = [];

  for (const d of sortedNewestFirst) {
    const list = datasetsByDate[d] || [];
    for (const item of list) {
      const key = getDedupeKey(item);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
  }

  return merged;
}

const MarketIntel = () => {
  const [datasetsByDate, setDatasetsByDate] = useState(() => buildInitialDatasets());
  const datasetsByDateRef = useRef(datasetsByDate);
  useEffect(() => {
    datasetsByDateRef.current = datasetsByDate;
  }, [datasetsByDate]);

  const historyDates = useMemo(() => getSortedDates(datasetsByDate), [datasetsByDate]);

  const [selectedDates, setSelectedDates] = useState(() => {
    const initialDates = getSortedDates(buildInitialDatasets());
    return initialDates.length > 0 ? [initialDates[0]] : [];
  });
  const [showAllHistory, setShowAllHistory] = useState(false);

  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedOrigin, setSelectedOrigin] = useState('Todos');
  const [selectedOperation, setSelectedOperation] = useState('Todos');
  const [onlyDirectDeal, setOnlyDirectDeal] = useState(false);
  const [sortBy, setSortBy] = useState('opportunity');
  const [discardedIds, setDiscardedIds] = useState([]);
  const [showAll, setShowAll] = useState(false);

  // Sincronizar fechas nuevas desde el backend cuando no estamos en tests unitarios
  useEffect(() => {
    if (isTestEnvironment()) return;

    let mounted = true;
    const syncHistoryFromBackend = async () => {
      try {
        const res = await fetch('http://localhost:3001/api/properties/history');
        if (!res.ok) return;
        const apiDates = await res.json();
        if (!Array.isArray(apiDates) || apiDates.length === 0) return;

        const sortedApiDates = [...apiDates].sort().reverse();
        const latestApiDate = sortedApiDates[0];
        const currentDatasets = datasetsByDateRef.current;

        const datesToFetch = sortedApiDates.filter(
          (d) => d === latestApiDate || !currentDatasets[d]
        );
        if (datesToFetch.length === 0) return;

        const fetchedEntries = await Promise.all(
          datesToFetch.map(async (d) => {
            try {
              const r = await fetch(`http://localhost:3001/api/properties/history/${d}`);
              if (!r.ok) return null;
              const data = await r.json();
              return Array.isArray(data) ? [d, data] : null;
            } catch {
              return null;
            }
          })
        );

        if (!mounted) return;
        const validEntries = fetchedEntries.filter(Boolean);
        if (validEntries.length > 0) {
          setDatasetsByDate((prev) => {
            const next = { ...prev };
            for (const [d, data] of validEntries) {
              next[d] = data;
            }
            return next;
          });
        }
      } catch {
        // Modo offline: mantener snapshots locales del bundle
      }
    };

    syncHistoryFromBackend();
    return () => {
      mounted = false;
    };
  }, []);

  const activeDatesList = useMemo(() => {
    if (showAllHistory) return historyDates;
    if (selectedDates.length > 0) return selectedDates;
    return historyDates;
  }, [showAllHistory, selectedDates, historyDates]);

  const properties = useMemo(() => {
    if (historyDates.length === 0) {
      return propertiesData;
    }
    const merged = mergeDatasetsForDates(activeDatesList, datasetsByDate);
    return merged.length > 0 ? merged : propertiesData;
  }, [historyDates.length, activeDatesList, datasetsByDate]);

  // Toggle directo por clic en fechas: selecciona al hacer clic y deselecciona al hacer clic de nuevo
  const handleToggleDate = (date) => {
    setShowAll(false);
    if (showAllHistory) {
      setShowAllHistory(false);
      setSelectedDates([date]);
      return;
    }
    if (selectedDates.includes(date)) {
      const next = selectedDates.filter((d) => d !== date);
      if (next.length === 0) {
        setSelectedDates([]);
        setShowAllHistory(true);
      } else {
        setSelectedDates(next);
      }
    } else {
      setSelectedDates([...selectedDates, date].sort().reverse());
    }
  };

  const handleSelectAllHistory = () => {
    setShowAllHistory(true);
    setSelectedDates([]);
    setShowAll(false);
  };

  // Toggle directo por clic en categorías: permite combinar varias (ej. Casa + Comercial) o volver a Todos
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

  // Toggle discard property ID
  const handleDiscard = (id) => {
    setDiscardedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Conteo por categoría para mostrar en los botones de filtro
  const categoryCounts = useMemo(() => {
    const counts = { Todos: properties.length, Casa: 0, Departamento: 0, Terreno: 0, Comercial: 0 };
    for (const p of properties) {
      if (p.type && counts[p.type] !== undefined) {
        counts[p.type]++;
      }
    }
    return counts;
  }, [properties]);

  // Process data (Categoría múltiple + Origen + Trato (Renta/Venta) + Trato Directo)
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

    // Sort data
    if (sortBy === 'price_asc') {
      list.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (list.some(p => p.opportunity_score !== undefined)) {
      list.sort((a, b) => (b.opportunity_score || 0) - (a.opportunity_score || 0));
    }

    return list;
  }, [properties, selectedCategories, selectedOrigin, selectedOperation, onlyDirectDeal, sortBy]);

  // Filtered dataset for KPIs and charts (excl. discarded)
  const activeProperties = useMemo(
    () => processedData.filter(p => !discardedIds.includes(p.id)),
    [processedData, discardedIds]
  );

  const hasTypedProperties = useMemo(() => properties.some(p => p.type), [properties]);

  return (
    <main className="main-content" style={{ animation: 'fadeIn 0.4s ease' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0 }}>Overview de Mercado</h1>
            {historyDates.length > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.78rem',
                  fontWeight: '600',
                  padding: '0.25rem 0.7rem',
                  borderRadius: '99px',
                  backgroundColor: showAllHistory ? 'rgba(16, 185, 129, 0.14)' : 'rgba(59, 130, 246, 0.15)',
                  border: showAllHistory ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(59, 130, 246, 0.35)',
                  color: showAllHistory ? '#34d399' : '#93c5fd'
                }}
              >
                {showAllHistory ? (
                  <>
                    <Layers size={13} /> Todo el historial ({historyDates.length} fechas)
                  </>
                ) : activeDatesList.length === 1 ? (
                  <>
                    <Calendar size={13} /> Fecha analizada: {activeDatesList[0]}
                  </>
                ) : (
                  <>
                    <Calendar size={13} /> {activeDatesList.length} fechas seleccionadas ({activeDatesList.join(', ')})
                  </>
                )}
              </span>
            )}
          </div>
          <p className="subtitle" style={{ marginTop: '0.25rem' }}>Análisis de rentas en Santiago, N.L. y áreas aledañas.</p>
        </div>
        <button style={{ 
          background: 'var(--text-primary)', 
          color: 'var(--bg-dark)', 
          border: 'none', 
          padding: '0.75rem 1.5rem', 
          borderRadius: '99px',
          fontWeight: '600',
          cursor: 'pointer',
          transition: 'var(--transition-fast)'
        }}
        onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
        onMouseOut={(e) => e.target.style.transform = 'scale(1)'}>
          Exportar Reporte
        </button>
      </header>

      {/* KPI Cards (based on active/non-discarded properties) */}
      <SummaryCards properties={activeProperties} />

      {/* Historial de Datos (Fechas Analizadas) - arriba del filtrado por tipo de propiedad */}
      {historyDates.length > 0 && (
        <section
          className="glass-panel animate-fade-in"
          style={{
            padding: '1rem 1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            animationDelay: '0.1s'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Historial de Datos
            </span>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              {showAllHistory
                ? `Mostrando todas las fechas (${historyDates.length}) · haz clic en cualquier fecha para aislarla`
                : `Haz clic para seleccionar o deseleccionar fechas (${activeDatesList.length} activa${activeDatesList.length > 1 ? 's' : ''})`}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleSelectAllHistory}
              className={`history-pill-btn ${showAllHistory ? 'history-pill-all-active' : ''}`}
            >
              <Layers size={14} color={showAllHistory ? 'var(--accent-neon)' : 'var(--text-secondary)'} />
              <span>Todo el Historial</span>
              <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>({historyDates.length})</span>
            </button>

            {historyDates.map((date, idx) => {
              const isSelected = !showAllHistory && activeDatesList.includes(date);
              const count = datasetsByDate[date]?.length || 0;

              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => handleToggleDate(date)}
                  title={isSelected ? `Deseleccionar ${date}` : `Seleccionar ${date}`}
                  className={`history-pill-btn ${isSelected ? 'history-pill-active' : ''}`}
                >
                  <Calendar size={13} color="var(--accent-gold)" />
                  <span>{date}</span>
                  {idx === 0 && (
                    <span style={{ fontSize: '0.62rem', padding: '0.05rem 0.35rem', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.16)', color: '#34d399' }}>
                      Último
                    </span>
                  )}
                  <span style={{ fontSize: '0.72rem', opacity: 0.7 }}>({count})</span>
                  {isSelected && <Check size={12} color="#60a5fa" />}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Toolbar for category multi-select, origin, operation, direct deal checklist & sorting */}
      <div className="filter-toolbar animate-fade-in" style={{ animationDelay: '0.15s', flexWrap: 'wrap', gap: '1rem', marginBottom: 0 }}>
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
                {cat}
                {hasTypedProperties ? ` (${categoryCounts[cat] ?? 0})` : ''}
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
        
        {/* Market Grid (displays all processed properties, with option to discard) */}
        <MarketGrid 
          properties={processedData} 
          discardedIds={discardedIds} 
          onDiscard={handleDiscard}
          showAll={showAll}
          setShowAll={setShowAll}
        />
      </div>

      <style>{`
        .history-pill-btn {
          padding: 0.45rem 0.8rem;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background-color: rgba(255, 255, 255, 0.03);
          color: var(--text-secondary);
          cursor: pointer;
          transition: 0.18s ease;
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          font-size: 0.8rem;
          font-weight: 500;
        }
        .history-pill-btn:hover {
          background-color: rgba(255, 255, 255, 0.08);
          color: var(--text-primary);
        }
        .history-pill-active {
          background-color: rgba(59, 130, 246, 0.16);
          border-color: rgba(59, 130, 246, 0.45);
          color: var(--text-primary);
          font-weight: 600;
        }
        .history-pill-all-active {
          background-color: rgba(16, 185, 129, 0.14);
          border-color: rgba(16, 185, 129, 0.45);
          color: #34d399;
          font-weight: 600;
        }
      `}</style>
    </main>
  );
};

export default MarketIntel;
