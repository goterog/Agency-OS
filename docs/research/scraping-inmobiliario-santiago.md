# Investigación Open Source: Scraping Inmobiliario Local (Mercado Libre, Facebook Marketplace y Portales MX)

> Datos de GitHub (⭐, licencia, última actividad) consultados vía API el **19/10/2026**. Ninguno de los repositorios externos ha sido instalado todavía en el proyecto: este informe sirve para trazar la decisión de arquitectura antes de implementar.

## TL;DR

Actualmente [`cazaOportunidades.js`](../../server/agents/cazaOportunidades.js) utiliza peticiones HTTP simples (`axios` + `cheerio`), lo cual funciona en **Lamudi** pero es bloqueado sistemáticamente por el antibot de **Mercado Libre** (`suspicious-traffic` / `gz-account-verification`) y no puede acceder a **Facebook Marketplace** (donde se concentra la mayor oferta de **trato directo / particulares** en Santiago, N.L.).

La solución se divide en **4 capas**, combinando herramientas open source probadas:

| Capa | Problema que resuelve | Mejor candidato Open Source |
|---|---|---|
| 🕷️ **1. Motor de Scraping y Evasión Anti-Bot (Node.js)** | Evitar bloqueos de Cloudflare/DataDome en Mercado Libre e Inmuebles24 manteniendo el stack en Node.js | **Crawlee (`apify/crawlee`)** (26.2k ⭐, Apache-2.0) + **Playwright** + **Rebrowser Patches (`rebrowser/rebrowser-patches`)** (1.4k ⭐, MIT) |
| 🏪 **2. Extracción en Facebook Marketplace** | Capturar rentas/ventas de particulares en Santiago, N.L. con sesión persistente e intercepción de GraphQL | **Patrón / Adaptación de `danyk20/facebook-marketplace-scraper`** (MIT, 2026) o **`XD-MHLOO/facebook-gql-scraper`** (44 ⭐, MIT, 2026) |
| 📦 **3. Extracción en Mercado Libre Inmuebles (MLM)** | Extraer listados de `inmuebles.mercadolibre.com.mx` sin caer en el bloqueo de `axios` | **Playwright con perfil persistente + intercepción del estado JSON (`__PRELOADED_STATE__`)** (inspirado en `GadielRP/mercadolibre-real-estate-scraper` y `PabloAlaniz/MercadoLibre-Scraper`) |
| 🧠 **4. Clasificador "Trato Directo vs. Inmobiliaria"** | Filtrar ruido de agencias y priorizar dueños directos y gangas locales | **Heurística de vendedor + LLM ligero / Regex** sobre descripción, teléfono y número de publicaciones activas del vendedor |

---

## 1. 🕷️ Motores de Scraping y Evasión Anti-Bot (Frameworks Base)

Para reemplazar `axios + cheerio` en portales protegidos sin salir del ecosistema de `server/` (Node.js) o mediante un worker especializado:

| Proyecto | ⭐ | Licencia | Lenguaje | Último Push | Evaluación y Encaje |
|---|---|---|---|---|---|
| [apify/crawlee](https://github.com/apify/crawlee) | **26.2k** | Apache-2.0 | TypeScript / Node.js | 19/10/2026 | **Encaje nativo con `server/`.** Permite combinar `CheerioCrawler` (para portales rápidos como Lamudi) y `PlaywrightCrawler` (para Mercado Libre y FB Marketplace) bajo una misma cola, con rotación automática de sesiones, fingerprints de navegador, reintentos y almacenamiento JSON. |
| [rebrowser/rebrowser-patches](https://github.com/rebrowser/rebrowser-patches) | **1.4k** | MIT | JS / Node.js | 19/10/2026 | **Crítico en 2026.** Parchea la fuga de `Runtime.Enable` en el protocolo CDP de Playwright/Puppeteer que hoy usan Cloudflare, DataDome y Meta para detectar navegadores automatizados. Reemplaza al antiguo `puppeteer-extra` (sin actividad desde 2024). |
| [D4Vinci/Scrapling](https://github.com/D4Vinci/Scrapling) | **88.7k** | BSD-3-Clause | Python | 19/10/2026 | Framework líder en Python en 2026 con `StealthyFetcher` integrado (bypassea Cloudflare Turnstile/Interstitial de caja) y selectores adaptativos que sobreviven a cambios de diseño. Excelente si se prefiere un microservicio/script en Python o su servidor MCP (`scrapling-fetch-mcp`). |
| [unclecode/crawl4ai](https://github.com/unclecode/crawl4ai) | **85.9k** | Apache-2.0 | Python | 19/10/2026 | Convierte páginas dinámicas en Markdown/JSON limpio listo para LLMs. Muy útil cuando las descripciones son texto libre desestructurado. |
| [browserbase/stagehand](https://github.com/browserbase/stagehand) | **25.7k** | MIT | TypeScript | 19/10/2026 | SDK sobre Playwright que combina código determinista con `extract()` asistido por IA cuando cambia el DOM. |
| [firecrawl/firecrawl](https://github.com/firecrawl/firecrawl) | **193.1k** | **AGPL-3.0** | TypeScript | 19/10/2026 | Muy potente, pero su licencia es **AGPL-3.0** y requiere infraestructura pesada (Redis/workers) o API de pago. |

---

## 2. 🏪 Scrapers para Facebook Marketplace (Oferta Local / Trato Directo)

Facebook Marketplace es la fuente más rica de **rentas y ventas publicadas por dueños directos** en municipios como Santiago, N.L. (El Cercado, Los Rodríguez, San Pedro Álamo, La Cieneguilla, Los Cavazos), pero bloquea el acceso anónimo.

| Proyecto | ⭐ | Licencia | Lenguaje | Último Push | Hallazgos Técnicos Clave |
|---|---|---|---|---|---|
| [danyk20/facebook-marketplace-scraper](https://github.com/danyk20/facebook-marketplace-scraper) | 4 | MIT | Python (Playwright) | 05/10/2026 | **El diseño más limpio y moderno (octubre 2026), pensado para agentes IA (96% test coverage).** Documenta 4 hallazgos esenciales:<br>1. **Perfil persistente (`userDataDir`):** Te logueas una sola vez en modo `--headed` (resolviendo 2FA) y reutiliza la sesión.<br>2. **Intercepción GraphQL en scroll:** No depende de selectores CSS frágiles; lee los lotes JSON que Facebook envía por red mientras hace scroll.<br>3. **Ordenar por "Más recientes":** Descubrió que ordenar por precio en FB oculta hasta el 90% de los anuncios.<br>4. **Scraping en 2 fases + Historial del Vendedor:** Visita el detalle para extraer la descripción completa y **cuántas publicaciones más tiene el vendedor** (clave para detectar si es dueño directo o corredor inmobiliario). |
| [XD-MHLOO/facebook-gql-scraper](https://github.com/XD-MHLOO/facebook-gql-scraper) | 44 | MIT | Python | 12/10/2026 | **Sin navegador (100% GraphQL).** Usa un archivo `facebook_cookies.json` exportado del navegador y consulta directamente el endpoint GraphQL de Facebook (incluyendo módulo `marketplace`). Cuando Meta rota los `doc_id`, los redescubre con V8 ligero. Muy rápido, aunque más expuesto a bloqueos de cuenta si no se controla el rate limit. |
| [passivebot/facebook-marketplace-scraper](https://github.com/passivebot/facebook-marketplace-scraper) | 404 | Sin licencia | Python | 29/04/2024 | El más popular históricamente (Playwright + BeautifulSoup), pero sin actualizaciones desde 2024 y sin licencia explícita (`NOASSERTION`). |
| [Marketscrape/marketscrape-web](https://github.com/Marketscrape/marketscrape-web) | 45 | MIT | JS / Python | 23/10/2024 | Combina scraping de FB Marketplace con un modelo que puntúa qué tan buena oferta es cada anuncio frente al promedio. |

---

## 3. 📦 Scrapers para Mercado Libre Inmuebles y Portales de México

| Proyecto / Enfoque | ⭐ | Licencia | Lenguaje | Último Push | Notas |
|---|---|---|---|---|---|
| [PabloAlaniz/MercadoLibre-Scraper](https://github.com/PabloAlaniz/MercadoLibre-Scraper) | 11 | Sin licencia | Python | 08/04/2026 | Incluye un módulo específico para inmuebles (`PropertyScraper`, `PropertyProductDetail`) con soporte para México (`mx`), normalización de moneda y m². |
| [GadielRP/mercadolibre-real-estate-scraper](https://github.com/GadielRP/mercadolibre-real-estate-scraper) | 0 | Sin licencia | Python (Playwright) | 01/10/2025 | Usa Playwright con *rate limiting* para evitar el bloqueo `gz-account-verification` que hoy sufre nuestro `cazaOportunidades.js`. |
| **Extracción de Estado Hidratado (`__PRELOADED_STATE__` / JSON-LD)** | — | Propio | Node.js (Playwright) | — | En lugar de parsear clases CSS como `.poly-card` que cambian cada mes, Mercado Libre e Inmuebles24 inyectan en el HTML inicial un script JSON con los datos estructurados de cada propiedad (coordenadas, tipo de vendedor, antigüedad, m², precio exacto). Con Playwright + `rebrowser-patches` se carga la página real y se lee ese JSON directamente. |

---

## 4. Arquitectura Propuesta para `Caza Oportunidades v3.0`

```mermaid
flowchart TD
    subgraph Orquestador["🤖 Caza Oportunidades v3 (Node.js / Crawlee + Playwright)"]
        QUEUE["Cola de Búsqueda Geográfica<br/>(Santiago, N.L. · Radio 15 km)"]
        SESSION["Sesión Persistente Local<br/>(server/.browser-profile)"]
    end

    subgraph Fuentes["🌐 Fuentes de Datos (Multicapa)"]
        F1["🏪 Facebook Marketplace<br/>(Intercepción GraphQL en scroll)"]
        F2["📦 Mercado Libre Inmuebles<br/>(Playwright Stealth + Estado JSON)"]
        F3["🏢 Lamudi / Inmuebles24<br/>(Cheerio / Playwright)"]
    end

    subgraph Inteligencia["🧠 Pipeline de Enriquecimiento y Filtrado"]
        DEDUP["Deduplicación Cross-Portal<br/>(Precio + Zona + m² + Similitud de Título)"]
        DIRECT["Detector Trato Directo<br/>(¿Vendedor con <=2 anuncios? ¿Texto 'trato directo'?)"]
        PARSER["Extractor de Texto Libre<br/>(Regex / LLM para m², recámaras, colonia y WhatsApp)"]
        SCORE["Cálculo Opportunity Score v2<br/>(Descuento vs. mediana por m² de la zona + Bono Trato Directo)"]
    end

    STORE["💾 src/data/properties.json<br/>+ src/data/archive/properties_YYYY-MM-DD.json"]

    QUEUE --> SESSION
    SESSION --> F1 & F2 & F3
    F1 & F2 & F3 --> DEDUP --> DIRECT --> PARSER --> SCORE --> STORE
```

### Cómo detectaremos "Ofertas Locales Directas" vs. "Inmobiliarias"
En Facebook Marketplace y Mercado Libre los dueños directos suelen publicar con menos estructura pero mejores precios. El pipeline aplicará una clasificación automática (`seller_type: "directo" | "inmobiliaria"`):
1. **Volumen del vendedor:** En FB Marketplace y Mercado Libre, si el perfil del anunciante tiene **1 o 2 propiedades publicadas**, se etiqueta como `directo`; si tiene 5+ inmuebles o palabras como *"Bienes Raíces"*, *"Asesor"*, *"Inmobiliaria"*, *"Remax"*, *"Century21"*, se etiqueta como `inmobiliaria`.
2. **Extracción desde descripción libre:** Muchos particulares en FB Marketplace ponen `$10,000` y escriben en la descripción *"Rento casa en El Cercado, 2 cuartos, cochera, trato directo sin aval, informes al 81..."*. Un extractor híbrido (Regex + LLM opcional) rescatará `bedrooms`, `area_m2`, `phone` y `zone` desde la descripción.
3. **Opportunity Score v2:** En lugar de reglas fijas (`if price < 15000`), calculará la **mediana de precio por m² en cada sub-zona de Santiago** (El Cercado, Los Rodríguez, Congregación La Boca, El Uro/Carretera Nacional) y otorgará mayor puntaje a las propiedades cuyo precio esté significativamente por debajo de su sub-zona y sean de **trato directo**.

---

## 5. Opciones de Implementación (Adoptar / Fork / Integrar / Construir)

| Opción | Estrategia | Esfuerzo | Ventajas | Riesgos |
|---|---|---|---|---|
| **Opción A (Recomendada): Integrar en Node.js (`Crawlee` + `Playwright` + `rebrowser-patches`) inspirándonos en el flujo de `danyk20`** | **Integrar / Construir sobre librerías MIT/Apache** | Medio (2-3 sesiones) | Mantiene todo el backend unificado en Node.js (`server/`). Reutiliza la lógica de sesión persistente e intercepción GraphQL de `danyk20/facebook-marketplace-scraper` directamente en JS. | Requiere iniciar sesión 1 vez manualmente en una ventana de Chromium local para guardar la cookie de Facebook. |
| **Opción B: Híbrido Node.js + Worker Python (`danyk20` + `Scrapling`)** | **Adoptar librerías Python vía CLI/subproceso** | Bajo-Medio (1-2 sesiones) | Aprovecha directamente `pip install facebook-marketplace-scraper` y `scrapling` (que ya resuelve Cloudflare en Python) invocados por `server.js` con `child_process`. | Introduce doble stack (Node.js + Python 3.13) en el entorno de desarrollo. |
| **Opción C: Basado en GraphQL puro sin navegador (`XD-MHLOO/facebook-gql-scraper`)** | **Adoptar / Integrar** | Bajo | Consumo mínimo de RAM/CPU al no abrir Chromium. | Mayor riesgo de bloqueo de cuenta en Facebook si Meta detecta peticiones GraphQL sin telemetría de navegador. |

---

## 6. Spikes de Validación Sugeridos (~1 h cada uno)

1. **Spike 1 (Mercado Libre con Playwright Stealth):** Reemplazar la llamada `axios.get` de `scrapeMercadoLibre()` por una instancia de Playwright con `rebrowser-patches` y verificar la extracción de las rentas de `inmuebles.mercadolibre.com.mx/inmuebles/renta/nuevo-leon/santiago/` sin bloqueo `gz-account-verification`.
2. **Spike 2 (Facebook Marketplace con Perfil Persistente):** Crear un comando `npm run fb:login` que abra Chromium con `userDataDir: './server/.fb-profile'` en `facebook.com/marketplace` para iniciar sesión una vez, y probar una búsqueda en radio de 15 km alrededor de Santiago, N.L. (`25.4242, -100.1522`) interceptando las respuestas GraphQL.
3. **Spike 3 (Clasificador Trato Directo + UI Badge):** Añadir los campos `seller_type` (`"directo"` | `"inmobiliaria"`) y `source` (`"Facebook Marketplace"` | `"Mercado Libre"` | `"Lamudi"`) al contrato de `properties.json` y mostrarlos como insignias filtrables en [`MarketGrid.jsx`](../../src/components/MarketGrid.jsx).

> [!WARNING]
> **Consideraciones de Seguridad y Licencias:**
> - **Sesión de Facebook:** El directorio `server/.fb-profile` y cualquier archivo `facebook_cookies.json` contienen sesiones activas y **deben estar siempre en `.gitignore`**. Se recomienda usar una cuenta secundaria y mantener intervalos humanos (máximo 2-3 ejecuciones al día con pausas aleatorias).
> - **Licencias:** `apify/crawlee` (Apache-2.0), `rebrowser/rebrowser-patches` (MIT), `danyk20/facebook-marketplace-scraper` (MIT) y `D4Vinci/Scrapling` (BSD-3-Clause) son 100% libres para uso comercial y modificación. Evitar copiar código de repositorios sin licencia declarada (`NOASSERTION`) como `passivebot` o `PabloAlaniz`.
