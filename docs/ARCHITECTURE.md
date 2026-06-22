# Contexto Persistente y Arquitectura de Agency OS

Este documento sirve como base de memoria técnica para cualquier Agente de IA o desarrollador humano que escale *Agency OS*.

## Reglas y Filosofía de Diseño
- **Premium Aesthetics:** Todo componente UI nuevo debe seguir las directrices globales definidas en `index.css`. Obligatorio mantener el modo oscuro, el uso de de `var(--bg-card)` para paneles con "glassmorphismo" (blur).
- **Componentización:** No sobresaturar las páginas (`.jsx`). Todo widget visual o tarjeta debe separarse modularmente en `src/components/`.

## Arquitectura de Flujo de la Aplicación
1. `src/main.jsx`: Archivo de entrada de Vite. Inyecta `index.css` y `App.jsx`.
2. `src/App.jsx`: Gestor de Rutas central (`BrowserRouter`). Define el layout general.
3. `src/layouts/MainLayout.jsx`: Contiene la barra lateral global (*sidebar*) que persiste en todas las navegaciones y carga el resto del contenido en el `<Outlet />`.
4. Páginas base en `src/pages/`:
   - `MarketIntel.jsx`: Lee de un source de datos crudo y distribuye información en widgets (KPIs, Recharts).
   - `AgentsManager.jsx`: Lógica de renderizado del equipo de inteligencia artificial (`AgentCard`). Mantiene una terminal visual de "logs".

## Estructura de Datos Base (`properties.json`)
Cualquier script de **Web Scraping** o Base de Datos diseñado en el futuro debe empujar los registros cumpliendo esta interfaz estricta:
\`\`\`json
{
  "id": "STG-XXX",
  "title": "String",
  "zone": "String",
  "price": Number,
  "area_m2": Number,
  "bedrooms": Number,
  "bathrooms": Number,
  "type": "String",
  "amenities": ["Array<String>"],
  "status": "available | rented",
  "opportunity_score": Number (1-100)
}
\`\`\`
