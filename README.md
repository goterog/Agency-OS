# Agency OS (Sistema Operativo Inmobiliario)

Un sistema operativo "Playground" para agencias inmobiliarias impulsado por Inteligencia Artificial estructurada. Este proyecto fue iniciado iterativamente probando capacidades agenticas para el análisis del mercado inmobiliario y automatización de flujos de trabajo.

---

## 🛠️ Requisitos Previos

Antes de ejecutar el proyecto, asegúrate de tener instalado:
* **Node.js** (versión 18.0 o superior recomendada)
* **npm** (incluido con Node.js)

---

## 🚀 Guía de Inicio Rápido

Sigue estos pasos para instalar y correr el proyecto localmente:

### 1. Instalar Dependencias
Desde la raíz del proyecto, ejecuta:
```bash
npm install
```

### 2. Ejecutar Servidor de Desarrollo
Para iniciar la aplicación en modo desarrollo con recarga rápida en caliente (HMR):
```bash
npm run dev
```
Por defecto, Vite levantará el servidor en [http://localhost:5173](http://localhost:5173). Abre este enlace en tu navegador.

### 3. Construir para Producción
Si deseas empaquetar la aplicación optimizada para producción:
```bash
npm run build
```
Los archivos de distribución optimizados se generarán en la carpeta `dist/`.

### 4. Vista Previa del Build de Producción
Para levantar un servidor local que sirva los archivos compilados en `dist/` (útil para validar el build antes de desplegar):
```bash
npm run preview
```

---

## 📂 Módulos del Sistema

### 1. Market Intel (Inteligencia de Mercado - `/`)
Este módulo sirve como el centro analítico principal del inventario de propiedades disponibles.
* **Funcionamiento:** Lee datos estructurados en formato JSON ([properties.json](src/data/properties.json)) que simulan el output de un agente recolector web (Web Scraper).
* **Componentes:**
  * **Tarjetas Resumen ([SummaryCards.jsx](src/components/SummaryCards.jsx)):** Muestran métricas clave acumuladas de manera dinámica: total de propiedades activas, precio promedio de renta, precio promedio por metro cuadrado y el *Opportunity Score* más alto encontrado.
  * **Gráfico de Distribución ([DistributionChart.jsx](src/components/DistributionChart.jsx)):** Grafica el precio promedio de las rentas agrupadas por zonas utilizando barras interactivas de `recharts`.
  * **Tabla de Propiedades ([MarketGrid.jsx](src/components/MarketGrid.jsx)):** Lista detallada de propiedades que resalta las características y el *Opportunity Score* de cada una en formato tabular premium.
* **Operación:** Permite visualizar de forma interactiva la salud del mercado en áreas clave como Santiago, N.L. También incluye un botón (Mock) para exportar reportes analíticos.

### 2. Centro de Control de Agentes (`/agents`)
Interfaz visual diseñada para auditar, encender y apagar los empleados de IA delegados de la agencia.
* **Funcionamiento:** Administra el estado de simulación de tres agentes virtuales principales:
  * **Hunter AE-1:** Scraper web y analista de mercado (encargado de alimentar `properties.json`).
  * **Comms Lead-Bot:** Chatbot de WhatsApp y calificador de leads (espera de webhooks de Twilio).
  * **Legal Drafter:** Generador automático de contratos PDF.
* **Operación:**
  * Cada tarjeta ([AgentCard.jsx](src/components/AgentCard.jsx)) permite cambiar el estado del agente (`offline` 🔴, `idle` 🟡, `working` 🟢) mediante el botón de encendido.
  * Al encender un agente en modo `working` (ej. Hunter AE-1), este muestra subprocesos activos de monitoreo en tiempo real.
  * **Terminal de Logs:** Simula la actividad integrada del sistema, registrando de manera cronológica los eventos realizados por los agentes en el backend virtual.

---

## 🔄 Flujo de Trabajo del Sistema (Data & Logic Flow)

El flujo operativo estructurado del sistema sigue el siguiente ciclo conceptual:

```mermaid
graph TD
    A[Scraper Externo / Hunter AE-1] -->|Extrae información real| B[src/data/properties.json]
    B --> C[MarketIntel Page]
    C -->|Distribuye Props| D[SummaryCards]
    C -->|Distribuye Props| E[DistributionChart]
    C -->|Distribuye Props| F[MarketGrid]
    G[AgentsManager Page] -->|Controla Estado/Logs| H[AgentCard Components]
    H -->|Modifica logs simulados| I[Consola de Logs Central]
```

1. **Recolección:** Un flujo agentico (simulado actualmente por `Hunter AE-1`) extrae la información de portales inmobiliarios y actualiza el archivo `properties.json`.
2. **Consumo de Datos:** La interfaz web ([MarketIntel.jsx](src/pages/MarketIntel.jsx)) carga este JSON local de forma reactiva al iniciar.
3. **Procesamiento de Métricas:** Se computan dinámicamente promedios de precios, rangos de área en m² y scores de oportunidad de inversión.
4. **Visualización y Toma de Decisiones:** El director de la agencia visualiza la información y activa o desactiva agentes de seguimiento mediante el `/agents` dashboard según las anomalías detectadas en los datos de mercado.

---

## 🔜 Roadmap de Expansión
1. **Desacople de Backend:** Integrar base de datos en la nube (Supabase/Firebase) y API Express.js para reemplazar `properties.json` local.
2. **Materialización Real:** Conectar el botón de encendido de `Hunter AE-1` a un microservicio en NodeJS con Puppeteer.
3. **Integración WhatsApp:** Conectar `Comms Lead-Bot` a un webhook activo para procesar mensajes entrantes reales de WhatsApp en tiempo real.
4. **Oficina Visual de Agentes (en evaluación):** Dashboard tipo videojuego con agentes como avatares organizados por órgano operativo, flujos entre áreas, consumo de tokens/modelos y un "cerebro" de conexiones vectoriales. Ver investigación abajo.

---

## 🔬 Investigación y Decisiones (`docs/research/`)

Siguiendo la regla *"Investigar antes de construir"* ([.agents/AGENTS.md](.agents/AGENTS.md)) y la skill [`oss-research`](.agents/skills/oss-research/SKILL.md), las evaluaciones de proyectos open source se guardan en `docs/research/`:

* [dashboard-agentes-videojuego.md](docs/research/dashboard-agentes-videojuego.md): Panorama de oficinas visuales de agentes (Pixel Agents, Claw3D, Star-Office-UI), control planes (Paperclip, OpenClaw), simulaciones (AI Town) y observabilidad de tokens (LiteLLM, Langfuse).
* [starnet-evaluacion.md](docs/research/starnet-evaluacion.md): Evaluación de StarNet frente a las opciones anteriores y diseño de un plugin "Cerebro" (grafo de conocimiento vectorial y comunicación entre agentes).

