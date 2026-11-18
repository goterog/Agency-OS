# Contexto Persistente y Arquitectura de Agency OS

Este documento sirve como base de memoria técnica y referencia detallada para cualquier desarrollador humano o Agente de IA que busque escalar, operar o modificar *Agency OS*.

---

## 📁 Estructura del Proyecto

El sistema está diseñado bajo una arquitectura **Cliente-Servidor ligera** ejecutada con **React 19 + Vite 8** en el frontend (puerto `5174`) y **Node.js + Express 5** en el backend (puerto `3001`):

* **`/public`**: Assets estáticos accesibles directamente por la aplicación (`favicon.svg`, `icons.svg`).
* **`/server`**: Backend API y motor de ejecución de agentes.
  * [server.js](../server/server.js): Servidor Express (`:3001`) que administra el estado de los agentes en memoria, reporta el estado de sesión de Facebook (`fbStatus`), centraliza el buffer de logs y expone los endpoints REST (`/api/agents`, `/api/agents/logs`, `/api/agents/:id/activate`, `/api/agents/pipeline`, `/api/agents/fb-setup`, `/api/outbox`, `/api/properties/current`, `/api/properties/history`, `/api/properties/history/:date`).
  * **`agents/`**:
    * [cazaOportunidades.js](../server/agents/cazaOportunidades.js): Agente 1 — Recolector multicapa v3.0 (Facebook Marketplace → Mercado Libre Stealth Multicategoría → Lamudi Stealth → Respaldo local). Clasifica `operation` (`Renta` / `Venta`) y `seller_type` (`directo` / `inmobiliaria`), deduplica y calcula el *Opportunity Score v2*.
    * [fbMarketplace.js](../server/agents/fbMarketplace.js): Módulo especializado para Facebook Marketplace en Santiago, N.L. mediante perfil persistente, monitoreo automático de sesión (`c_user` en `fb-session.json`) e intercepción de lotes GraphQL.
    * [analistaMercado.js](../server/agents/analistaMercado.js): Agente 2 — Valuador zonal (`$/m²`) y detector de oportunidades subvaluadas; genera informes Markdown en `server/outbox/`.
    * [legalDrafter.js](../server/agents/legalDrafter.js): Agente 3 — Generador de fichas de negociación y borradores de Carta de Intención / Contrato para Nuevo León en `server/outbox/`.
    * [comunicacion.js](../server/agents/comunicacion.js): Agente 4 — Compilador de boletines ejecutivos para WhatsApp (`server/outbox/reporte_whatsapp_YYYY-MM-DD.txt`) con soporte para WhatsApp Web (`wa.me`) y CallMeBot API.
  * **`outbox/`**: Bandeja persistente de entregables generados por los agentes (`.md` y `.txt`), servida vía `/api/outbox`.
  * **`utils/`**:
    * [stealthBrowser.js](../server/utils/stealthBrowser.js): Lanzador de contexto persistente de Playwright (Chrome/Edge) con limpieza automática de procesos huérfanos/locks de perfil, parches de sigilo y geolocalización en Santiago, N.L.
    * [propertyParser.js](../server/utils/propertyParser.js): Clasificador de tipo de propiedad, operación (`Renta`/`Venta`), detector de **Trato Directo vs. Inmobiliaria**, deduplicador cross-portal y motor de *Opportunity Score v2*.
  * **`scripts/`**:
    * [fbSetup.js](../server/scripts/fbSetup.js): Asistente CLI (`npm run fb:setup`) para autenticar Facebook Marketplace una sola vez en el perfil persistente.
  * [.env.example](../server/.env.example): Plantilla de variables de entorno (`PORT`, `WHATSAPP_PHONE`, `CALLMEBOT_API_KEY`).
* **`/src`**: Directorio principal del frontend React.
  * **`components/`**: Componentes reutilizables y modulares libres de lógica de ruteo directa (con sus respectivos tests unitarios `*.test.jsx` en Vitest).
    * [AgentCard.jsx](../src/components/AgentCard.jsx): Tarjeta interactiva de control de estado y activación de cada agente.
    * [DistributionChart.jsx](../src/components/DistributionChart.jsx): Gráfico de dispersión (`ScatterChart` de **Recharts**) que cruza área ($m^2$) contra precio mensual.
    * [MarketGrid.jsx](../src/components/MarketGrid.jsx): Tabla de propiedades con soporte de descarte interactivo, enlaces externos, teléfonos y paginación rápida.
    * [SummaryCards.jsx](../src/components/SummaryCards.jsx): Panel superior de KPIs con cálculos dinámicos de mercado.
  * **`data/`**: Almacenamiento JSON local:
    * [properties.json](../src/data/properties.json): Dataset activo de propiedades.
    * **`archive/`**: Snapshots históricos diarios (`properties_YYYY-MM-DD.json`).
  * **`layouts/`**: Estructura general de navegación.
    * [MainLayout.jsx](../src/layouts/MainLayout.jsx): Plantilla principal con Header superior fijo (`Market Intel` y `Agentes Delegados`) y contenedor `<Outlet />` de ancho completo.
  * **`pages/`**: Vistas principales enlazadas por **React Router DOM v7**.
    * [MarketIntel.jsx](../src/pages/MarketIntel.jsx): Dashboard principal (`/`). Integra el selector toggle de **Historial de Datos** arriba del filtro de propiedades (clic para seleccionar/deseleccionar fechas únicas o múltiples y botón **Todo el Historial**), botones toggle multi-selección por categoría, selectores separados para **Origen** y **Trato** (`Renta`/`Venta`), checkbox independiente de **Trato Directo**, ordenamiento y estado de propiedades descartadas.
    * [AgentsManager.jsx](../src/pages/AgentsManager.jsx): Panel de control de agentes (`/agents`) sincronizado por polling con el backend y consola de logs centralizada.
    * [DataHistory.jsx](../src/pages/DataHistory.jsx): Vista histórica (`/history/:date`) con selector rápido de fechas analizadas y respaldo automático al bundle local de `src/data/archive/`.
  * **`App.jsx` & `main.jsx`**: Configuración de rutas e inicialización de la app.
  * **`index.css` & `App.css`**: Sistema de diseño visual Dark Analytics Premium.

---

## 🎨 Principios de Diseño y UI (Dark Analytics Premium)

1. **Glassmorphism**: Uso de paneles translúcidos (`backdrop-filter: blur(...)`), bordes sutiles (`rgba(255, 255, 255, 0.05)`) y sombras suaves.
2. **Paleta de Colores**:
   - Fondo: `#090a0f` (Negro profundo).
   - Tarjetas/Paneles: `var(--bg-card)` o `#12131a` con opacidad.
   - Textos: `var(--text-primary)` (`#f3f4f6`) y `var(--text-secondary)` (`#9ca3af`).
   - Acentos: `var(--accent-blue)` (`#3b82f6`), `var(--accent-gold)` (`#fbbf24`), y `var(--accent-neon)` (`#10b981`).
3. **Componentización Estricta**: Las páginas en `pages/` coordinan estado y datos, delegando la representación visual a `components/`.

---

## 🔄 Flujo de Datos del Dashboard (`MarketIntel` y `DataHistory`)

1. **Lectura de Origen:**
   - `MarketIntel.jsx` carga el inventario activo desde `src/data/properties.json`.
   - `DataHistory.jsx` solicita `GET http://localhost:3001/api/properties/history/:date`.
2. **Filtrado y Ordenamiento Reactivo:**
   - Se filtra por categoría (`Todos`, `Casa`, `Departamento`, `Terreno`, `Comercial`).
   - Se ordena por `opportunity_score` (descendente) o `price` (ascendente/descendente).
   - Se excluyen en memoria las propiedades marcadas en `discardedIds` para recalcular instantáneamente los KPIs y el gráfico.
3. **Cómputo en `SummaryCards`:**
   - Total de propiedades activas.
   - Promedio del precio de renta: $\text{Promedio} = \frac{\sum \text{price}}{\text{Total}}$.
   - Precio promedio por metro cuadrado sobre propiedades con área válida (`area_m2 > 0`).
   - `opportunity_score` máximo e identificación de la zona donde se ubica.
4. **Visualización en `DistributionChart` y `MarketGrid`:**
   - `DistributionChart` grafica cada propiedad como un punto $(x = \text{area\_m2}, y = \text{price})$ coloreado según su score ($\ge 85$ verde neón, $\ge 70$ azul, $< 70$ dorado).
   - `MarketGrid` despliega las filas con insignias de score, datos de contacto y enlace externo.

---

## 🤖 Arquitectura del Backend y Agentes (`server/`)

* **Estados de Agentes:** El servidor mantiene el estado (`idle`, `working`, `offline`) de cada agente registrado (`caza-oportunidades` y `comunicacion`).
* **Sincronización con UI:** `AgentsManager.jsx` realiza polling cada `2000ms` cuando hay al menos un agente en estado `working` y cada `5000ms` en reposo.
* **Contrato de Datos (`properties.json`)**:
  Todo agente recolector debe emitir objetos JSON que respeten esta interfaz:
  ```json
  {
    "id": "STG-LM-0",
    "title": "String",
    "zone": "String",
    "price": 12000,
    "area_m2": 150,
    "bedrooms": 3,
    "bathrooms": 2,
    "type": "Casa | Departamento | Terreno | Comercial",
    "amenities": ["Array<String>"],
    "status": "available | rented",
    "opportunity_score": 92,
    "link": "https://...",
    "phone": "String",
    "source": "Lamudi | Mercado Libre | Facebook Marketplace | backup"
  }
  ```
