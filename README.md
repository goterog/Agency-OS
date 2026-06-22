# Agency OS (Sistema Operativo Inmobiliario)

Un sistema operativo "Playground" para agencias inmobiliarias impulsado por Inteligencia Artificial estructurada. Este proyecto fue iniciado iterativamente probando capacidades agenticas.

## 🚀 Módulos Actuales

- **Market Intel (Inteligencia de Mercado - `/`):**
  Un dashboard dinámico (Vite + React) que consume un dataset (`properties.json`) extraído mediante Web Scraping (Browser Subagent). Visualiza distribución de inventario de propiedades (ej. Santiago, N.L.), precio por metro cuadrado y *Opportunity Score*.
  
- **Centro de Control de Agentes (`/agents`):**
  Módulo de interfaz gráfica para el despliegue y encendido de empleados IA delegados (Agentes). Los agentes actualmente en el panel representan la visión futura operativa B2B.

## 🛠️ Stack Tecnológico
- Vite + React Server
- React Router DOM (Single Page Application architecture)
- CSS (Diseño *Dark Analytics Premium* con Glassmorphism)
- Recharts (Gráficos analíticos)
- Lucide React (Íconos)

## 🔜 Siguientes Pasos (Roadmap de Expansión)

1. **Desacople de Backend:**
   Instalar un servidor con `Express.js` o integrar una base de datos (Supabase/Firebase) para manejar estado real en la nube, alejándonos del JSON estático local.
   
2. **Materialización de los Agentes Delegados:**
   - Construir el ejecutable real de **Hunter AE-1** usando librerías como Puppeteer para que, al apretar el botón en el dashboard, la IA rastree páginas reales.
   - Construir la arquitectura back-end del agente **Comms Lead-Bot**, conectando el dashboard mediante Webhooks a la API oficial de WhatsApp.

3. **Sistema de Autenticación B2B:**
   Restringir el "Agency OS" detrás de un inicio de sesión seguro para el director de la agencia.
