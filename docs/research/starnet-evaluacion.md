# Evaluación: StarNet vs. las opciones anteriores (+ "cerebro" vectorial)

> Consulta del **06/10/2026** (API de GitHub, README, `CODE_MAP.md`, `docs/PLUGINS.md` y código de `sidecar/`). **No lo he instalado ni probado.** Continúa el informe [dashboard-agentes-videojuego.md](dashboard-agentes-videojuego.md).

## Veredicto corto

**StarNet es la opción que más se acerca a tu visión de "videojuego + operación real"**, y merece pasar al primer puesto de la lista de evaluación. Su ventaja es que no es solo un visor: **ejecuta los agentes de verdad** y el plano que dibujas *es* el flujo de trabajo.

Tiene tres matices importantes:
- Es una **app de escritorio para un solo usuario**.
- La mantiene **una sola persona**.
- El **arte y la marca no son libres**.

El "cerebro" vectorial **es viable como plugin, sin forkear**.

---

## 1. Qué es StarNet

| Dato | Valor |
|---|---|
| Repo | [androoAGI/starnet](https://github.com/androoAGI/starnet) · **1.1k ⭐ · 216 forks** · creado 14/06/2026 |
| Actividad | Muy alta: release **v0.13.1 del 04/10/2026** (≈ una release por semana) |
| Licencia | **Código MIT.** ⚠️ El nombre, el logo, el arte y los sprites **no** entran en la licencia: un fork necesita nombre y arte propios. |
| Stack | App de escritorio Tauri 2 (Rust) + *sidecar* en Node (sin dependencias) + frontend **JS vanilla sin build** (canvas) |
| Plataformas | **Windows (la más probada)** y macOS. También corre en el navegador: `node sidecar/index.js` → `http://localhost:8787` |
| Modelos | BYOK con OpenRouter, Anthropic, OpenAI o Google (OAuth), y **Ollama en local (gratis)** |

**Su contrato de producto encaja casi palabra por palabra con lo que pediste:**
> *"Una **sala** es un equipo con capacidades acotadas, un **pasillo** es un carril de traspaso autorizado y un **objeto colocado** es un permiso real. El plano que dibujas **es** el flujo que ejecutan los agentes."*

Además, las salas encajan con tus **órganos operativos**, los pasillos con los **flujos entre áreas** y los objetos con las **herramientas o capacidades** de cada área.

### Lo que ya trae (según su documentación)
- **Tripulación real:** varios agentes en paralelo, cada uno con su propio workspace, transcript, memoria y permisos. Delegación (`team.dispatch`, `team.spawn`, `team.summon`) y **salas de chat de grupo** con límite de gasto por salto (`hopUsd`, `roomUsd`).
- **Costes reales:** ledger de gasto en USD, presupuestos y topes (`budget.js`, `budgetcaps.js`, `spend.js`).
- **Operación:** cron/rutinas, *Night Shift* (trabajo desatendido con correa ajustable), recetas, skills, conectores **MCP**, canales (Telegram, Discord, Slack, Signal, Matrix), voz y OUTBOX de entregables.
- **Memoria con vectores:** búsqueda híbrida **BM25 + embeddings** (`sidecar/embed.js`), con confianza que decae con el tiempo (`memcore.js`).
- **Extensibilidad:**
  - **Plugins** con ventanas propias (cualquier HTML/JS), backend en un proceso aparte, herramientas para la tripulación y hooks: `post_llm_call`, `post_tool_call`, `subagent_stop`, `on_memory_write`, `on_session_start/end`…
  - **Apps** que la propia tripulación construye a partir de una descripción.
- **Importa agentes** de OpenClaw y Hermes.

## 2. Riesgos y limitaciones

| Riesgo | Detalle | Impacto |
|---|---|---|
| **Un único mantenedor** | El único contribuidor (`androoAGI`) firma ~12.6k commits en 4 meses (un ritmo propio de desarrollo asistido por IA). | Si se detiene, el proyecto se detiene. Cambios frecuentes. Versión pre-1.0. |
| **Escritorio y monousuario** | Todo vive en local (`%APPDATA%\ai.skynet.harness`). No es un servidor web multiorganización como Paperclip. | Encaja mal como módulo *dentro* de Agency OS (React web). Funciona mejor como app paralela. |
| **Código difícil de forkear** | JS vanilla en archivos enormes: `world.js` ~5.6k líneas, `sidecar/index.js` >14k líneas. El propio autor lo describe como *"THE hotfile"*. | Personalizar el **mundo** en sí (nuevos tipos de sala, un cerebro dentro del mapa) obliga a forkear y pelear con un upstream muy rápido. |
| **Arte y marca** | Los sprites y el arte no son reutilizables. | Para uso interno no hay problema. Para un producto propio necesitas arte propio. |
| **Animación limitada** | Según el `CODE_MAP` (julio), solo el agente "héroe" camina; la tripulación permanece en sus puestos. | Puede haber cambiado (hay planes de *living crew*). Hay que comprobarlo en el spike. |
| **Gobierno formal** | Tiene consentimientos y aprobaciones por herramienta, pero no un organigrama con jerarquías ni multiempresa como Paperclip. | Si quieres "IA CEO que gobierna departamentos", Paperclip sigue siendo más explícito. |

## 3. Comparativa

| Criterio | **StarNet** | Paperclip | Pixel Agents | Claw3D / seo-os | AI Town |
|---|---|---|---|---|---|
| Sensación de videojuego | ⭐⭐⭐ estación pixel con salas | ⭐ dashboard clásico | ⭐⭐⭐ oficina pixel | ⭐⭐⭐ oficina 3D | ⭐⭐⭐ pueblo |
| Ejecuta agentes de verdad | ✅ runtime propio | ✅ orquesta agentes externos | ❌ solo observa | 🟡 seo-os sí (en su nicho) | ❌ simulación social |
| Espacios = órganos/funciones | ✅ **sala = equipo con capacidades** | ✅ organigrama | 🟡 "Areas" | 🟡 escritorios por especialista | ❌ |
| Flujos entre áreas | ✅ pasillos = traspasos | ✅ delegación | 🔜 roadmap | 🟡 orquestador | ❌ |
| Tokens y costes | ✅ ledger y topes | ✅ presupuestos | 🔜 roadmap | 🟡 | ❌ |
| Extensible sin fork | ✅ plugins y apps | ✅ plugins | 🟡 `HookProvider` | ❌ fork | ❌ fork |
| Web / multiusuario | ❌ escritorio | ✅ | 🟡 web local | 🟡 web local | ✅ |
| Licencia | MIT (arte no) | MIT | MIT | MIT / **AGPL** (seo-os) | MIT |
| Madurez / bus factor | 🟡 1 mantenedor, v0.13 | ✅ 97.7k ⭐, comunidad | ✅ 9.5k ⭐ | 🟡 | 🟡 poco activo |
| Encaje con Agency OS | 🟡 app paralela | ✅ API para integrar | ✅ fork de su webview | 🟡 | ❌ |

---

## 4. ¿Se puede tener un "cerebro" de conexiones vectoriales en StarNet?

**Sí. La vía limpia es un plugin "Cerebro"**: una ventana `wide` con un grafo de fuerzas, al estilo del grafo de Obsidian o del *brain chandelier* de seo-os. Su terminal es un objeto que colocas en una sala llamada **CEREBRO** dentro de la estación; al hacer clic en ella se abre el grafo. No hace falta tocar el código de StarNet.

### Cómo es el "cerebro" de seo-os (referencia)
Cada artefacto, afirmación o nota revisada que escribe un especialista se convierte en un **nodo** dentro de un vault Markdown por cliente (esquema `marketing-brain.v1`), indexado en SQLite. Se dibuja como una red de nodos dentro de una esfera 3D sobre la oficina (React Three Fiber), y al hacer clic en un nodo se abre la nota. Ojo: seo-os es **AGPL-3.0**, así que conviene inspirarse en la idea, no copiar el código.

### Diseño propuesto del plugin

```mermaid
flowchart LR
    subgraph StarNet["StarNet (sin modificar)"]
        RUNS["Runs de agentes"]
        MEM["Memoria: BM25 + embeddings"]
    end
    subgraph Plugin["Plugin CEREBRO"]
        HOOKS["main: hooks<br/>on_memory_write · post_llm_call<br/>post_tool_call · subagent_stop"]
        GRAPH["Constructor de grafo<br/>nodos + aristas + pesos"]
        STORE["starnet.store<br/>(4 MB por plugin)"]
        WIN["Ventana wide<br/>3d-force-graph o sigma.js"]
    end
    VAULT["Vault Markdown opcional<br/>(compatible con Obsidian)"]

    RUNS --> HOOKS
    MEM --> HOOKS
    HOOKS --> GRAPH --> STORE
    STORE -->|"starnet.backend.call('graph')"| WIN
    GRAPH -.-> VAULT
```

| Elemento del grafo | De dónde sale |
|---|---|
| **Nodos de agente** (tamaño = tokens o coste) | `post_llm_call` (uso) y `on_session_start/end` (actividad) |
| **Nodos de conocimiento** (memorias, notas, entregables) | `on_memory_write` y, opcionalmente, un vault Markdown con `[[enlaces]]` |
| **Aristas semánticas** (vecinos por similitud) | Embeddings de los nodos → *k* vecinos más cercanos por coseno (el mismo enfoque que `embed.js`) |
| **Aristas de autoría** (agente → memoria) | Procedencia del `on_memory_write` |
| **Aristas de comunicación** (agente → agente) | `subagent_stop` y delegaciones → **partículas animadas recorriendo la arista** (`linkDirectionalParticles` en 3d-force-graph) |
| **Agrupación por órgano** | Color de cluster = sala o departamento del agente |

**Librerías candidatas** (todas MIT y activas):

| Librería | ⭐ | Para qué |
|---|---|---|
| [3d-force-graph](https://github.com/vasturiano/3d-force-graph) | 6.4k | El look "cerebro 3D" con partículas de comunicación |
| [force-graph](https://github.com/vasturiano/force-graph) | 2.1k | La misma API en 2D, más ligera |
| [sigma.js](https://github.com/jacomyal/sigma.js) | 12.2k | Grafos 2D muy grandes |
| [cytoscape.js](https://github.com/cytoscape/cytoscape.js) | 11.2k | Análisis y layouts de grafos |

En Agency OS (React) existe además [react-force-graph](https://github.com/vasturiano/react-force-graph) (3.3k ⭐), así que el mismo componente serviría en cualquiera de los dos caminos.

### Puntos a verificar antes de comprometerse
1. **Qué campos traen los hooks.** Por ejemplo, si `post_llm_call` incluye uso de tokens y si `on_memory_write` incluye texto y agente. No está documentado al detalle; el spike lo resuelve registrando los payloads.
2. **Carga de librerías externas.** Hay que confirmar que la ventana de plugin admite librerías empaquetadas en la carpeta (sí admite assets relativos) y el rendimiento de WebGL dentro del frame sandbox.
3. **Origen de los embeddings.** El backend del plugin es Node con permisos del sistema, así que puede llamar a la API de embeddings de tu proveedor (Ollama u OpenAI-compatible). Leer los ficheros internos de memoria de StarNet funcionaría, pero acopla el plugin a un formato no público.
4. **Límite de almacenamiento.** `starnet.store` admite 4 MB por plugin. Un grafo grande necesitaría su propio archivo en disco, gestionado desde el backend.

> [!TIP]
> El "cerebro" más barato de todos: que los agentes escriban notas Markdown con `[[enlaces]]` en una carpeta vault. **Obsidian** la abre con su vista de grafo nativa sin programar nada, y después el plugin puede leer esa misma carpeta para dibujarla dentro de la estación.

---

## 5. Matriz de opciones actualizada

| Opción | Esfuerzo | Cuándo elegirla |
|---|---|---|
| **A★. StarNet tal cual + plugin CEREBRO** | Bajo-medio | Quieres la experiencia de juego **ya**, para uso propio o interno de la agencia, y estás dispuesto a aceptar la dependencia de un solo mantenedor. |
| **B. Paperclip + vista `/office` y cerebro en Agency OS** (react-force-graph + fork de Pixel Agents) | Medio-alto | Quieres un **producto web propio**, multiusuario e integrado en Agency OS, con gobierno formal. |
| **C. Fork de StarNet** | Alto | Solo si StarNet te convence pero necesitas cambiar el mundo en sí. Implica nombre y arte propios y mantener el fork contra un upstream muy rápido. |

Las opciones A y B no se excluyen: puedes empezar con A para validar la UX y la forma de trabajar, y llevar después lo aprendido (salas, pasillos, cerebro) a B si necesitas un producto web propio.

## 6. Spikes sugeridos para StarNet (~2-3 h en total, en Windows)

1. **Instalar:** usar el instalador de las [releases](https://github.com/androoAGI/starnet-releases/releases/latest) o `node sidecar/index.js` → `localhost:8787`. Conectar Ollama (gratis) o una key de OpenRouter.
2. **Modelar la agencia:** crear 3 salas (Inteligencia de Mercado, Ventas, Operaciones), unirlas con pasillos, asignar un agente a cada una y lanzar una tarea que cruce las tres. Observar el movimiento, los traspasos y el ledger de gasto.
3. **Plugin mínimo:** EXTENSIONS → *Create a plugin*. Añadir un hook que registre en el log los payloads de `post_llm_call`, `on_memory_write` y `subagent_stop`, y dibujar un `force-graph` con esos datos.
4. **Decidir** entre A, B y C con la experiencia real.
