# Investigación: Dashboard "videojuego" para orquestar agentes de IA

> Datos de GitHub (⭐, licencia, última actividad) consultados vía API el **05/10/2026**. No he instalado ni probado ningún proyecto todavía: es un mapa para decidir qué evaluar primero.

## TL;DR

Tu idea se divide en **4 capas**, y para cada una ya hay piezas open source maduras. No hace falta construir desde cero:

| Capa | Qué resuelve de tu visión | Mejor candidato |
|---|---|---|
| 🧠 **Cerebro / Control plane** | Organigrama, órganos/funciones, delegación, presupuestos, gobierno | **Paperclip** (97.7k ⭐, MIT) |
| 🎮 **Capa visual (juego)** | Avatares en oficinas/zonas, movimiento, estados, comunicación | **Pixel Agents** (2D, 9.5k ⭐, MIT) o **Claw3D** (3D, 2.3k ⭐, MIT) |
| 💸 **Modelos y tokens** | Enrutar entre modelos, coste por agente/equipo, límites | **LiteLLM** (60k ⭐) + **Langfuse** (35k ⭐) |
| 🧱 **Motor para personalizar** | Construir tu propia vista dentro de Agency OS | **PixiJS** / **Phaser** (2D), **React Three Fiber** (3D), **React Flow** (flujos) |

**Recomendación:** **Paperclip** como cerebro + una **capa visual derivada (fork) de Pixel Agents o Claw3D** conectada por eventos, con **LiteLLM** como gateway de modelos/tokens. Agency OS puede incorporarlo como un módulo `/office`.

---

## 1. 🎮 Capa visual: "oficinas de agentes" (lo más cercano a tu idea)

Es una tendencia muy fuerte de 2026: visualizadores que convierten sesiones de agentes en personajes que caminan, se sientan, escriben y piden ayuda.

| Proyecto | ⭐ | Licencia | Estilo | Notas clave |
|---|---|---|---|---|
| [pixel-agents-hq/pixel-agents](https://github.com/pixel-agents-hq/pixel-agents) | 9.5k | MIT | 2D pixel art | Extensión VS Code + `npx pixel-agents` (web). Interfaz `HookProvider` agnóstica de agente. **"Areas"**: zonas con nombre en la oficina a las que se asignan agentes (≈ departamentos). Editor de layout, subagentes y equipos. Su roadmap contempla barras de vida por tokens/rate limits, personajes orquestadores y traspaso de tareas. Hoy la integración de referencia es Claude Code. |
| [ringhyacinth/Star-Office-UI](https://github.com/ringhyacinth/Star-Office-UI) | 7.5k | Código MIT, **arte solo para uso no comercial** | 2D pixel | Para OpenClaw. Backend Flask. Los agentes se mueven entre escritorio, sala de descanso o "rincón de bugs" según su estado. |
| [iamlukethedev/Claw3D](https://github.com/iamlukethedev/Claw3D) | 2.3k | MIT | 3D isométrico | React + Three.js / R3F. Reuniones, revisiones y flujos en 3D. Ya existe un **plugin para Paperclip** ([claw3d-plugin](https://github.com/KenMikkalson/claw3d-plugin)) y un caso análogo al tuyo: [seo-os](https://github.com/AgriciDaniel/seo-os), un "SO de agencia SEO" sobre Claw3D. |
| [wickedapp/openclaw-office](https://github.com/wickedapp/openclaw-office) | 205 | MIT | 2D generado | Anima la **delegación de tareas** (Agente A → Orquestador → Agente B), registro de actividad y seguimiento de costes. |
| [W17ant/Claude-Office](https://github.com/W17ant/Claude-Office) | 198 | MIT | Isométrico pixel | Hooks de Claude Code → WebSocket. Chat estilo Slack con enrutamiento por rol (Debugger, Frontend…). |
| [dandacompany/deskrpg](https://github.com/dandacompany/deskrpg) | 148 | Revisar | 3D miniatura | Para Hermes Agent: escritorios, reuniones por turnos, kanban, cron, multiusuario. |
| [IvanWng97/pixtuoid](https://github.com/IvanWng97/pixtuoid) | 485 | MIT | Terminal | Oficina pixel en la terminal, varios pisos. |

**Conclusión:** son excelentes **capas de visualización**, pero casi todas *observan* agentes de programación (Claude Code / OpenClaw). Ninguna es, por sí sola, el "cerebro" de una empresa.

## 2. 🧠 Cerebro / Control plane (organizar la empresa de IA)

| Proyecto | ⭐ | Licencia | Encaje |
|---|---|---|---|
| [paperclipai/paperclip](https://github.com/paperclipai/paperclip) | **97.7k** | MIT | **El que más encaja con "órganos operativos".** Modela una empresa: **organigrama** (roles, jerarquías, a quién reporta cada uno), objetivos, **presupuestos por empresa/agente/proyecto** con alertas y pausa automática, *heartbeats* (los agentes despiertan cuando tienen trabajo), aprobaciones, rutinas programadas, multiorganización, skills compartidas y equipos listos para instalar. Puedes traer tu propio agente: Claude Code, Codex, Cursor u OpenClaw. |
| [openclaw/openclaw](https://github.com/openclaw/openclaw) | 391k | MIT | Runtime de agente personal con gateway. A su alrededor se ha formado el mayor ecosistema de "oficinas" visuales. |
| [crewAIInc/crewAI](https://github.com/crewAIInc/crewAI) | 59k | MIT | Framework en Python: los *crews* encajan de forma natural con los departamentos. Útil si quieres programar la lógica tú mismo. |
| [FoundationAgents/MetaGPT](https://github.com/FoundationAgents/MetaGPT) / [OpenBMB/ChatDev](https://github.com/OpenBMB/ChatDev) | 71k / 34k | MIT / Apache | "Empresas de software" con roles. ChatDev incluye un visualizador. Están más orientados a investigación y a programar. |
| Constructores visuales: [n8n](https://github.com/n8n-io/n8n) (207k, fair-code), [Dify](https://github.com/langgenius/dify) (158k), [Langflow](https://github.com/langflow-ai/langflow) (155k, MIT), [Flowise](https://github.com/FlowiseAI/Flowise) (55k) | — | Varias | Muy buenos para **diseñar flujos con nodos**, pero sin avatares. Se pueden usar como "músculo" de cada departamento. |

## 3. 🌆 Simulaciones de mundos con agentes (estilo "Los Sims")

| Proyecto | ⭐ | Licencia | Notas |
|---|---|---|---|
| [a16z-infra/ai-town](https://github.com/a16z-infra/ai-town) | 10.6k | MIT | Kit desplegable: mapa con personajes que caminan y conversan (Convex + PixiJS). Es buena base de **motor de mundo**, pero los agentes son sociales, no trabajadores: habría que reemplazar su bucle de agente. |
| [joonspk-research/generative_agents](https://github.com/joonspk-research/generative_agents) | 22k | Apache-2.0 | El paper original de "Smallville". Sin actividad desde 2024. |
| [workadventure/workadventure](https://github.com/workadventure/workadventure) | 5.8k | Revisar | Oficina virtual multiusuario estilo RPG de 16 bits, con mapas de Tiled. Sirve para meter agentes como bots junto a humanos. |
| [microsoft/TinyTroupe](https://github.com/microsoft/TinyTroupe) | 7.6k | MIT | Simulación de personas para insights de negocio. Sin capa visual. |

## 4. 💸 Modelos, tokens y observabilidad

| Proyecto | ⭐ | Rol |
|---|---|---|
| [BerriAI/litellm](https://github.com/BerriAI/litellm) | 60k | **Gateway de modelos**: una sola API para más de 100 LLMs, enrutamiento y *fallbacks*, coste y presupuesto por clave, equipo o usuario. Es el lugar natural para medir el uso de tokens por agente. |
| [langfuse/langfuse](https://github.com/langfuse/langfuse) | 35k | Trazas, evaluaciones y coste por ejecución. Sirve para "ver qué pensó y gastó cada agente". |
| [AgentOps-AI/agentops](https://github.com/AgentOps-AI/agentops) | 5.9k | SDK de monitorización y costes para CrewAI, AutoGen y otros. |
| [disler/claude-code-hooks-multi-agent-observability](https://github.com/disler/claude-code-hooks-multi-agent-observability) | 1.5k | Patrón de referencia: **hooks → eventos → dashboard en tiempo real**. |
| [JingbiaoMei/Tokdash](https://github.com/JingbiaoMei/Tokdash) | 85 | Mapas de calor de tokens y cuotas por proveedor. |

## 5. 🧱 Librerías para construir tu vista a medida

- **2D juego:** [PixiJS](https://github.com/pixijs/pixijs) (48k, MIT, el que usa AI Town) · [Phaser](https://github.com/phaserjs/phaser) (40k, MIT, motor de juego completo con tilemaps y físicas)
- **3D:** React Three Fiber / Three.js (lo usa Claw3D)
- **Flujos entre agentes como grafo:** [React Flow / xyflow](https://github.com/xyflow/xyflow) (38.6k, MIT)

---

## Arquitectura propuesta

```mermaid
flowchart LR
    subgraph Cerebro["🧠 Cerebro (Paperclip)"]
        ORG["Organigrama / Órganos"]
        TASKS["Tareas y Heartbeats"]
        BUD["Presupuestos y Aprobaciones"]
    end
    subgraph Runtime["🤖 Agentes"]
        A1["Claude Code / Codex"]
        A2["OpenClaw / CrewAI"]
        A3["Flujos n8n / Dify"]
    end
    GW["💸 LiteLLM Gateway"]
    OBS["🔍 Langfuse"]
    BUS["📡 Bus de eventos (WebSocket)"]
    VIEW["🎮 Vista /office en Agency OS<br/>(fork Pixel Agents o Claw3D)"]

    ORG --> TASKS --> Runtime
    Runtime -->|llamadas LLM| GW --> OBS
    BUD -.límites.-> GW
    Cerebro -->|eventos: tarea, delegación| BUS
    Runtime -->|hooks: estado| BUS
    GW -->|tokens / coste| BUS
    BUS --> VIEW
```

Cómo se corresponde con tu visión:
- **Espacios por órgano/función** → departamentos del organigrama de Paperclip ↔ "Areas" de Pixel Agents o salas de Claw3D.
- **Agentes moviéndose y comunicándose** → los eventos de delegación y mensajes se animan como desplazamientos y bocadillos de diálogo.
- **Tokens y modelos** → LiteLLM emite el coste por agente, que se muestra como "barra de energía" o presupuesto sobre cada avatar.
- **IA como cerebro** → Paperclip (o un agente "CEO" dentro de Paperclip) mantiene el orden, los presupuestos y las aprobaciones.

## Opciones de camino

| Opción | Esfuerzo | Ventaja | Riesgo |
|---|---|---|---|
| **A. Ensamblar rápido:** Paperclip + plugin Claw3D | Bajo (días) | Validas la experiencia completa casi sin código | Dependes de un plugin pequeño de la comunidad; la estética no es tuya |
| **B. Híbrido (recomendada):** Paperclip + LiteLLM como backend, y vista `/office` propia en Agency OS a partir de un fork de Pixel Agents (MIT) | Medio (semanas) | Control total de la UX y alineado con Agency OS (React/Vite) | Hay que mantener el adaptador de eventos |
| **C. Mundo simulado:** fork de AI Town | Alto | Muy "videojuego" | Pensado para simulación social, no para operar; además depende de Convex |

## Siguientes pasos sugeridos (spikes de ~1 h cada uno)

1. Levantar **Paperclip** en local, crear una empresa "Agencia Inmobiliaria" con 3 órganos (Inteligencia de Mercado, Ventas, Operaciones) y revisar su API y su sistema de plugins.
2. Ejecutar `npx pixel-agents` y probar **Claw3D** para decidir entre estética 2D y 3D.
3. Levantar **LiteLLM** como proxy y comprobar que reporta el gasto por clave/agente.
4. Decidir la opción (A/B/C) y diseñar el contrato de eventos (`agent.status`, `task.delegated`, `message.sent`, `tokens.used`).

> [!WARNING]
> Revisa las licencias antes de reutilizar código: el arte de Star-Office-UI es solo para uso no comercial; n8n es *fair-code*; LiteLLM y Langfuse tienen directorios *enterprise* con licencia distinta (por eso la API de GitHub los marca como `NOASSERTION`).
