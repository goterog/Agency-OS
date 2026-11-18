# Agency OS (Sistema Operativo Inmobiliario)

Un sistema operativo "Playground" y centro de comando para agencias inmobiliarias impulsado por agentes de Inteligencia Artificial. Combina un dashboard analítico en tiempo real con un backend de ejecución de agentes para recolección de mercado (scraping multicapa) y automatización de reportes por WhatsApp.

---

## 🛠️ Requisitos Previos

Antes de ejecutar el proyecto, asegúrate de tener instalado:
* **Node.js** (versión 18.0 o superior recomendada)
* **npm** (incluido con Node.js)

---

## 🚀 Guía de Inicio Rápido

Sigue estos pasos para instalar y correr el proyecto completo (Frontend + Backend) localmente:

### 1. Instalar Dependencias
Desde la raíz del proyecto, instala las dependencias del frontend y del servidor backend:
```bash
npm install
cd server && npm install && cd ..
```

### 2. Configurar Variables de Entorno y Sesión de Facebook (Opcional)
Copia el archivo de ejemplo en `server/` y añade tu número y API Key de CallMeBot si deseas habilitar el envío real de reportes por WhatsApp:
```bash
cp server/.env.example server/.env
```
Para habilitar la extracción autenticada de ofertas de trato directo en **Facebook Marketplace**, inicia sesión una sola vez en el navegador con perfil persistente:
```bash
npm run fb:setup
```
*(También puedes lanzarlo desde el botón **"Conectar Sesión FB Marketplace"** en la vista `/agents`; el sistema detecta automáticamente la cookie autenticada `c_user` y actualiza el botón a **🟢 FB Marketplace Conectado**).*

### 3. Ejecutar Servidor de Desarrollo (Frontend + Backend)
El script `dev` utiliza `concurrently` para levantar en paralelo tanto la interfaz en Vite como el servidor Express:
```bash
npm run dev
```
* **Frontend (Vite):** [http://localhost:5174](http://localhost:5174)
* **Backend API (Express):** [http://localhost:3001](http://localhost:3001)

### 4. Ejecutar Pruebas Unitarias y Linter
```bash
npm test
npm run lint
```

### 5. Construir y Previsualizar para Producción
```bash
npm run build
npm run preview
```

---

## 📂 Módulos del Sistema

### 1. Market Intel (Inteligencia de Mercado — `/`)
Centro analítico principal del inventario de propiedades disponibles en **Santiago, N.L.** ([MarketIntel.jsx](src/pages/MarketIntel.jsx)):
* **Tarjetas Resumen ([SummaryCards.jsx](src/components/SummaryCards.jsx)):** Muestran métricas clave calculadas dinámicamente sobre las propiedades activas: total de propiedades, precio promedio de renta, precio promedio por $m^2$ y el *Opportunity Score* más alto.
* **Gráfico de Distribución ([DistributionChart.jsx](src/components/DistributionChart.jsx)):** Grafica la relación área ($m^2$) vs. precio mensual mediante un diagrama de dispersión (`ScatterChart` de `recharts`) coloreado por nivel de oportunidad.
* **Tabla de Propiedades ([MarketGrid.jsx](src/components/MarketGrid.jsx)):** Listado interactivo con filtros por categoría (`Casa`, `Departamento`, `Terreno`, `Comercial`), ordenamiento por score o precio, enlaces directos al anuncio original, teléfono de contacto y botón para descartar/restaurar propiedades del cálculo en tiempo real.

### 2. Centro de Control de Agentes Colaborativos (`/agents`)
Interfaz conectada al backend Express (`http://localhost:3001/api`) para orquestar, activar y auditar los **4 agentes operativos** de la agencia ([AgentsManager.jsx](src/pages/AgentsManager.jsx)):
* **1. Caza oportunidades ([cazaOportunidades.js](server/agents/cazaOportunidades.js)):** Scraper multicapa v3.0 (**Facebook Marketplace** → **Mercado Libre Stealth** → **Lamudi** → Respaldo local). Deduplica, clasifica `Trato Directo` vs. `Inmobiliaria`, calcula el `opportunity_score`, actualiza [`src/data/properties.json`](src/data/properties.json) y guarda un snapshot en `src/data/archive/`.
* **2. Analista de Mercado ([analistaMercado.js](server/agents/analistaMercado.js)):** Audita estadísticamente el inventario por sub-zona de Santiago, N.L. (mediana de precio y `$/m²`), detecta las Top 5 oportunidades subvaluadas (con soporte opcional para enriquecimiento vía Ollama local) y emite un informe en `server/outbox/analisis_mercado_YYYY-MM-DD.md`.
* **3. Legal & Fichas ([legalDrafter.js](server/agents/legalDrafter.js)):** Selecciona las mejores oportunidades de Trato Directo y genera fichas de negociación (con oferta objetivo sugerida al -8% y guion de contacto) junto con un borrador de **Carta de Intención y Contrato Base (Nuevo León)** en `server/outbox/fichas_y_contratos_YYYY-MM-DD.md`.
* **4. Comunicación ([comunicacion.js](server/agents/comunicacion.js)):** Compila el boletín ejecutivo listo para WhatsApp en `server/outbox/reporte_whatsapp_YYYY-MM-DD.txt` (con botón directo para abrir en WhatsApp Web `wa.me` o envío automático vía CallMeBot).
* **Orquestación en Cadena (Pipeline Colaborativo) y Bandeja `Outbox`:** Permite ejecutar los 4 agentes en secuencia con traspaso automático (`[HANDOFF]`), filtrar la terminal de eventos en tiempo real por agente y previsualizar/copiar cualquier entregable de `server/outbox/` sin salir de la pantalla.

### 3. Selección por Fecha Analizada y Filtros de Mercado (`/` y `/history/:date`)
En la página principal **Market Intel** (`/`), justo encima del filtrado por tipo de propiedad ([MarketIntel.jsx](src/pages/MarketIntel.jsx)), se encuentra la barra de **Historial de Datos** donde cada ejecución del scraper aparece como un botón seleccionable con su conteo de propiedades:
* **Selección directa con clic (única o múltiple):** Haz clic sobre cualquier fecha para seleccionarla y vuelve a hacer clic sobre ella para deseleccionarla (permite combinar, por ejemplo, los dos últimos scrapes con deduplicación automática; si no queda ninguna seleccionada activa **Todo el Historial**).
* **Todo el historial:** Pulsa **Todo el Historial** para consolidar todas las fechas archivadas.
* **Filtros combinables por tipo, origen, trato y trato directo:** Los botones de tipo de propiedad (`Casa`, `Departamento`, `Terreno`, `Comercial`) también funcionan en modo toggle multi-selección, acompañados de selectores separados para **Origen** (`Facebook Marketplace`, `Mercado Libre`, `Lamudi`), **Trato** (`Renta y Venta`, `Solo Renta`, `Solo Venta`) y un checkbox independiente para **🤝 Trato Directo**.
* **Navegación superior y vista directa (`/history/:date`):** [MainLayout.jsx](src/layouts/MainLayout.jsx) provee un header superior compacto (`Market Intel` y `Agentes Delegados`), mientras que `/history/:date` sigue disponible en [DataHistory.jsx](src/pages/DataHistory.jsx) con respaldo local automático.

---

## 🔄 Flujo de Trabajo del Sistema (Data & Logic Flow)

```mermaid
graph TD
    UI_AGENTS["/agents (AgentsManager)"] -->|POST /api/agents/:id/activate| API["server/server.js (Express :3001)"]
    API -->|Ejecuta| AG1["Agente: Caza Oportunidades"]
    API -->|Ejecuta| AG2["Agente: Comunicación"]
    AG1 -->|Escribe JSON activo| DATA["src/data/properties.json"]
    AG1 -->|Archiva snapshot| ARCHIVE["src/data/archive/properties_YYYY-MM-DD.json"]
    AG2 -->|Lee Top 3 y envía| WA["WhatsApp (CallMeBot API)"]
    DATA --> MARKET["/ (MarketIntel)"]
    ARCHIVE -->|GET /api/properties/history/:date| HIST["/history/:date (DataHistory)"]
    MARKET & HIST --> CARDS["SummaryCards"]
    MARKET & HIST --> CHART["DistributionChart"]
    MARKET & HIST --> GRID["MarketGrid"]
```

---

## 🔜 Roadmap de Expansión
1. **Scraping Local Avanzado (v3.0 — en planificación):** Evolucionar `Caza oportunidades` con Playwright + Evasión Anti-Bot para capturar ofertas de **trato directo** en **Facebook Marketplace** y **Mercado Libre Inmuebles** en Santiago, N.L.
2. **Recarga Reactiva de Propiedades:** Servir `properties.json` también vía API/SSE para reflejar cambios sin depender de recarga de Vite.
3. **Oficina Visual de Agentes y Cerebro Vectorial (en evaluación):** Dashboard tipo videojuego con agentes como avatares organizados por órgano operativo y grafo de conocimiento vectorial.

---

## 🔬 Investigación y Decisiones (`docs/research/`)

Siguiendo la regla *"Investigar antes de construir"* ([.agents/AGENTS.md](.agents/AGENTS.md)) y la skill [`oss-research`](.agents/skills/oss-research/SKILL.md), las evaluaciones de proyectos open source se guardan en `docs/research/`:

* [dashboard-agentes-videojuego.md](docs/research/dashboard-agentes-videojuego.md): Panorama de oficinas visuales de agentes (Pixel Agents, Claw3D, Star-Office-UI), control planes (Paperclip, OpenClaw), simulaciones (AI Town) y observabilidad de tokens (LiteLLM, Langfuse).
* [starnet-evaluacion.md](docs/research/starnet-evaluacion.md): Evaluación de StarNet frente a las opciones anteriores y diseño de un plugin "Cerebro" (grafo de conocimiento vectorial y comunicación entre agentes).
* [scraping-inmobiliario-santiago.md](docs/research/scraping-inmobiliario-santiago.md): Evaluación de motores y scrapers open source (Crawlee, Rebrowser Patches, Scrapling, `danyk20/facebook-marketplace-scraper`) para capturar ofertas locales y de trato directo en Facebook Marketplace y Mercado Libre en Santiago, N.L.
