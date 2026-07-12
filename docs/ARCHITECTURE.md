# Contexto Persistente y Arquitectura de Agency OS

Este documento sirve como base de memoria técnica y referencia detallada para cualquier desarrollador humano o Agente de IA que busque escalar, operar o modificar *Agency OS*.

---

## 📁 Estructura del Proyecto

El código está estructurado como una Single Page Application (SPA) modular basada en **React 19** y **Vite 8**:

* **`/public`**: Contiene assets estáticos accesibles directamente por la aplicación (e.g. `favicon.svg`).
* **`/src`**: Directorio principal del código fuente.
  * **`assets/`**: Recursos visuales internos de la aplicación.
  * **`components/`**: Componentes reutilizables y modulares libres de lógica de ruteo directa.
    * [AgentCard.jsx](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/src/components/AgentCard.jsx): Tarjeta de control de estado simulado e interfaz de logs de cada agente.
    * [DistributionChart.jsx](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/src/components/DistributionChart.jsx): Gráficos estadísticos e interactivos usando la librería **Recharts**.
    * [MarketGrid.jsx](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/src/components/MarketGrid.jsx): Renderizador de tabla premium para el inventario de propiedades.
    * [SummaryCards.jsx](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/src/components/SummaryCards.jsx): Panel superior de KPIs con cálculos dinámicos de mercado.
  * **`data/`**: Contiene la base de datos simulada en formato plano:
    * [properties.json](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/src/data/properties.json): Dataset principal de propiedades extraídas.
  * **`layouts/`**: Estructura general de navegación.
    * [MainLayout.jsx](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/src/layouts/MainLayout.jsx): Plantilla principal que encapsula el Sidebar persistente y define el contenedor de renderizado (`<Outlet />`).
  * **`pages/`**: Páginas de entrada enlazadas por el enrutador.
    * [MarketIntel.jsx](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/src/pages/MarketIntel.jsx): Página de inicio. Carga la información de mercado y distribuye los props a los componentes del dashboard.
    * [AgentsManager.jsx](file:///C:/Users/Guillermo%20Otero/.gemini/antigravity/worktrees/Agency-OS/update-docs-create-agent/src/pages/AgentsManager.jsx): Panel de control de agentes y terminal de logs centralizada.
  * **`App.jsx`**: Configuración de rutas usando **React Router DOM v7** y declaración de la estructura base.
  * **`main.jsx`**: Punto de entrada de React. Inicializa la app y carga los estilos globales.
  * **`index.css` & `App.css`**: Contienen el sistema de diseño visual (colores HSL, variables CSS globales, estilos de scrollbar y animaciones de entrada).

---

## 🎨 Principios de Diseño y UI (Dark Analytics Premium)

La interfaz de usuario está construida bajo los siguientes estándares de diseño:
1. **Glassmorphism**: Uso extendido de fondos semitransparentes mediante `backdrop-filter: blur(...)`, bordes finos con colores opacos muy bajos (`rgba(255, 255, 255, 0.05)`) y sombras suaves.
2. **Paleta de Colores**:
   - Fondo: `#090a0f` (Negro profundo).
   - Tarjetas/Paneles: `var(--bg-card)` o `#12131a` con opacidad.
   - Textos: `var(--text-primary)` (`#f3f4f6`) y `var(--text-secondary)` (`#9ca3af`).
   - Acentos: `var(--accent-blue)` (`#3b82f6`), `var(--accent-gold)` (`#fbbf24`), y `var(--accent-neon)` (`#10b981`).
3. **Componentización Estricta**: No se debe saturar el código de las páginas en `pages/`. Cualquier elemento visual autónomo (gráficos, KPIs, listados) debe separarse en `components/`.

---

## 🔄 Flujo de Datos del Dashboard

El flujo de información en la página **Market Intel** ocurre de forma reactiva y unidireccional:

1. **Lectura de Origen:** `MarketIntel.jsx` importa directamente `properties.json`.
2. **Cómputo en SummaryCards:**
   - Se calcula dinámicamente la cantidad de elementos.
   - Se calcula el promedio del precio de renta: \(\text{Promedio} = \frac{\sum \text{price}}{\text{Total}}\).
   - Se calcula el precio promedio por metro cuadrado: \(\text{Precio/m}^2 = \frac{\sum (\text{price} / \text{area\_m2})}{\text{Total}}\).
   - Se encuentra el `opportunity_score` máximo mediante un algoritmo de búsqueda lineal.
3. **Agrupación en DistributionChart:**
   - El componente agrupa las propiedades según su propiedad `zone`.
   - Se calcula el promedio de precio para cada zona.
   - Recharts se alimenta de esta estructura agrupada para renderizar el `<BarChart>`.
4. **Despliegue en MarketGrid:**
   - Las propiedades se mapean a filas de tabla (`<tr>`).
   - Se calcula visualmente el score de oportunidad y se le asigna un color condicional (verde para alto, amarillo para medio, rojo para bajo).

---

## 🤖 Funcionamiento del Centro de Control de Agentes

El módulo `/agents` gestiona e ilustra la orquestación del backend conceptual:

* **Estados de Agentes:** Cada agente maneja un estado local reactivo (`status`) que puede transicionar entre:
  - `offline`: Representa un agente apagado o inactivo. No consume recursos de cómputo.
  - `idle`: Estado de espera o standby. El agente está encendido pero no está procesando tareas.
  - `working`: Estado de ejecución activa. Muestra un efecto de brillo animado (`pulse`) y despliega los subprocesos simulados activos en la consola local del agente.
* **Terminal de Logs:** Simula la sincronización y comunicación en tiempo real de los agentes con el núcleo del sistema operativo. Esto provee retroalimentación visual al director sobre qué tareas (e.g. scrapeo de portales, espera de webhooks, desactivación manual) se están realizando.
* **Estructura de Datos Base (`properties.json`)**:
  Cualquier agente diseñado para alimentar el inventario (como el scraper real que reemplace a `Hunter AE-1`) debe emitir objetos JSON que cumplan estrictamente con esta interfaz:
  ```json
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
  ```
