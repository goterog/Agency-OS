import fs from 'fs';
import path from 'path';
import {
  launchStealthContext,
  cleanupOrphanedProfileProcesses,
  BROWSER_PROFILE_DIR
} from '../utils/stealthBrowser.js';
import {
  detectPropertyType,
  detectOperationType,
  normalizeSantiagoZone,
  extractPropertyMetrics,
  classifySellerType
} from '../utils/propertyParser.js';

const FB_SESSION_FILE = path.join(BROWSER_PROFILE_DIR, 'fb-session.json');
const FB_COOKIES_FILE = path.join(BROWSER_PROFILE_DIR, 'fb-cookies.json');
let loginWindowContext = null;
let isOpeningLoginWindow = false;

function defaultLog(agent, text) {
  console.log(`[${agent}] ${text}`);
}

function saveFacebookSession(data) {
  try {
    if (!fs.existsSync(BROWSER_PROFILE_DIR)) {
      fs.mkdirSync(BROWSER_PROFILE_DIR, { recursive: true });
    }
    fs.writeFileSync(FB_SESSION_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // Ignorar error de escritura en disco
  }
}

function normalizeSameSite(val) {
  const lower = String(val || '').toLowerCase();
  if (lower === 'strict') return 'Strict';
  if (lower === 'lax') return 'Lax';
  return 'None';
}

/**
 * Guarda cookies de Facebook (p. ej. exportadas desde Firefox: `c_user` + `xs`, JSON o header)
 * para reutilizarlas en Playwright sin requerir ventana visible de login.
 */
export function saveFacebookCookies({
  c_user = '',
  xs = '',
  datr = '',
  rawJson = '',
  rawInput = '',
  addLog = defaultLog
} = {}) {
  const cookieMap = new Map();
  const raw = rawJson || rawInput || '';

  if (typeof raw === 'string' && raw.trim()) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of list) {
          if (item && item.name && item.value !== undefined) {
            cookieMap.set(String(item.name).trim(), {
              name: String(item.name).trim(),
              value: String(item.value).trim(),
              domain: item.domain && String(item.domain).includes('facebook.com')
                ? String(item.domain)
                : '.facebook.com',
              path: item.path || '/',
              httpOnly: Boolean(item.httpOnly),
              secure: item.secure !== false,
              sameSite: normalizeSameSite(item.sameSite)
            });
          } else if (item && (item.c_user || item.xs)) {
            if (item.c_user) cookieMap.set('c_user', { name: 'c_user', value: String(item.c_user).trim(), domain: '.facebook.com', path: '/', httpOnly: false, secure: true, sameSite: 'None' });
            if (item.xs) cookieMap.set('xs', { name: 'xs', value: String(item.xs).trim(), domain: '.facebook.com', path: '/', httpOnly: true, secure: true, sameSite: 'None' });
            if (item.datr) cookieMap.set('datr', { name: 'datr', value: String(item.datr).trim(), domain: '.facebook.com', path: '/', httpOnly: true, secure: true, sameSite: 'None' });
          }
        }
      } catch (err) {
        throw new Error(`El JSON de cookies no es válido: ${err.message}`);
      }
    } else {
      // Formato header de cookies: "c_user=12345; xs=abcde; datr=xyz"
      for (const pair of trimmed.split(';')) {
        const eqIdx = pair.indexOf('=');
        if (eqIdx <= 0) continue;
        const name = pair.slice(0, eqIdx).trim();
        const value = pair.slice(eqIdx + 1).trim();
        if (name && value) {
          cookieMap.set(name, {
            name,
            value,
            domain: '.facebook.com',
            path: '/',
            httpOnly: name === 'xs' || name === 'datr',
            secure: true,
            sameSite: 'None'
          });
        }
      }
    }
  } else if (Array.isArray(raw)) {
    for (const item of raw) {
      if (item?.name && item.value !== undefined) {
        cookieMap.set(String(item.name).trim(), {
          name: String(item.name).trim(),
          value: String(item.value).trim(),
          domain: item.domain || '.facebook.com',
          path: item.path || '/',
          httpOnly: Boolean(item.httpOnly),
          secure: item.secure !== false,
          sameSite: normalizeSameSite(item.sameSite)
        });
      }
    }
  }

  if (String(c_user || '').trim()) {
    cookieMap.set('c_user', {
      name: 'c_user',
      value: String(c_user).trim(),
      domain: '.facebook.com',
      path: '/',
      httpOnly: false,
      secure: true,
      sameSite: 'None'
    });
  }
  if (String(xs || '').trim()) {
    cookieMap.set('xs', {
      name: 'xs',
      value: String(xs).trim(),
      domain: '.facebook.com',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'None'
    });
  }
  if (String(datr || '').trim()) {
    cookieMap.set('datr', {
      name: 'datr',
      value: String(datr).trim(),
      domain: '.facebook.com',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'None'
    });
  }

  const cUserCookie = cookieMap.get('c_user');
  const xsCookie = cookieMap.get('xs');

  if (!cUserCookie?.value || !xsCookie?.value) {
    throw new Error('Se requieren las cookies "c_user" y "xs" de Facebook para vincular la sesión.');
  }

  if (!fs.existsSync(BROWSER_PROFILE_DIR)) {
    fs.mkdirSync(BROWSER_PROFILE_DIR, { recursive: true });
  }
  const cookiesArray = Array.from(cookieMap.values());
  fs.writeFileSync(FB_COOKIES_FILE, JSON.stringify(cookiesArray, null, 2), 'utf-8');

  const sessionInfo = {
    connected: true,
    userId: cUserCookie.value,
    method: 'firefox-cookies',
    updatedAt: new Date().toISOString()
  };
  saveFacebookSession(sessionInfo);

  addLog(
    'Sistema',
    `✅ Sesión de Facebook Marketplace vinculada exitosamente mediante cookies de Firefox (c_user: ${cUserCookie.value}).`
  );

  return sessionInfo;
}

/**
 * Devuelve el estado actual de la sesión de Facebook Marketplace y si la ventana de login está abierta.
 */
export function checkFacebookSessionStatus() {
  let sessionData = null;
  if (fs.existsSync(FB_SESSION_FILE)) {
    try {
      sessionData = JSON.parse(fs.readFileSync(FB_SESSION_FILE, 'utf-8'));
    } catch {
      sessionData = null;
    }
  }

  const cookiesFile = path.join(BROWSER_PROFILE_DIR, 'fb-marketplace', 'Default', 'Network', 'Cookies');
  const hasProfileCookies = fs.existsSync(cookiesFile);

  return {
    connected: Boolean(sessionData?.connected),
    userId: sessionData?.userId || null,
    method: sessionData?.method || null,
    updatedAt: sessionData?.updatedAt || null,
    hasProfileCookies,
    hasSavedCookies: fs.existsSync(FB_COOKIES_FILE),
    loginWindowOpen: Boolean(loginWindowContext) || isOpeningLoginWindow
  };
}

/**
 * Búsquedas focalizadas en Facebook Marketplace para Santiago, N.L.
 * Incluye tanto Renta como Venta (casas, departamentos, terrenos/quintas y locales).
 * Inspirado en el enfoque de danyk20/facebook-marketplace-scraper:
 * - sortBy=creation_time_descend para evitar que el filtro de precios de FB oculte anuncios
 * - intercepción de respuestas GraphQL + extracción de scripts Relay hidratados
 */
const FB_SEARCH_QUERIES = [
  { query: 'casa renta santiago nuevo leon', operation: 'Renta', categoryHint: 'Casa' },
  { query: 'departamento loft renta santiago el cercado', operation: 'Renta', categoryHint: 'Departamento' },
  { query: 'terreno quinta renta santiago nuevo leon', operation: 'Renta', categoryHint: 'Terreno' },
  { query: 'local bodega renta santiago el cercado', operation: 'Renta', categoryHint: 'Comercial' },
  { query: 'terreno venta trato directo santiago nuevo leon', operation: 'Venta', categoryHint: 'Terreno' },
  { query: 'casa quinta venta santiago nuevo leon trato directo', operation: 'Venta', categoryHint: 'Casa' }
];

/**
 * Recorre recursivamente cualquier payload JSON (GraphQL / Relay) de Facebook
 * buscando nodos de Marketplace con título y precio.
 */
function extractNodesFromGraphQLJson(obj, results = []) {
  if (!obj || typeof obj !== 'object') return results;

  // Estructura típica de un nodo de Facebook Marketplace
  const title =
    obj.marketplace_listing_title ||
    obj.custom_title ||
    (obj.listing && obj.listing.marketplace_listing_title);

  const priceAmount =
    obj.listing_price?.amount ||
    obj.formatted_price?.text ||
    obj.price?.amount;

  const listingId = obj.id || obj.listing_id || (obj.listing && obj.listing.id);

  if (title && priceAmount && listingId && String(listingId).match(/^\d{10,25}$/)) {
    let rawPrice = 0;
    const numericAmount = obj.listing_price?.amount ?? obj.price?.amount;
    if (numericAmount !== undefined && numericAmount !== null && /^\d+(?:\.\d+)?$/.test(String(numericAmount).trim())) {
      rawPrice = Math.round(parseFloat(String(numericAmount).trim()));
    } else {
      rawPrice = parseInt(String(priceAmount).replace(/[^0-9]/g, ''), 10) || 0;
    }
    const locationName =
      obj.location?.reverse_geocode?.city_page?.display_name ||
      obj.location?.reverse_geocode?.city ||
      obj.location_text?.text ||
      'Santiago, Nuevo León';

    const sellerName =
      obj.marketplace_listing_seller?.name ||
      obj.seller?.name ||
      '';

    const subtitles = Array.isArray(obj.custom_sub_titles_with_rendering_flags)
      ? obj.custom_sub_titles_with_rendering_flags.map(s => s?.subtitle || '').join(' · ')
      : '';

    results.push({
      id: String(listingId),
      title: String(title).trim(),
      price: rawPrice,
      location: locationName,
      sellerName,
      description: `${subtitles} ${obj.redacted_description?.text || ''}`.trim()
    });
  }

  if (Array.isArray(obj)) {
    for (const item of obj) {
      extractNodesFromGraphQLJson(item, results);
    }
  } else {
    for (const key of Object.keys(obj)) {
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        extractNodesFromGraphQLJson(obj[key], results);
      }
    }
  }

  return results;
}

/**
 * Ejecuta el scraping de Facebook Marketplace para Santiago, N.L.
 * Si el perfil persistente tiene sesión activa, extrae tanto GraphQL en scroll como tarjetas DOM.
 */
export async function scrapeFacebookMarketplace({ addLog = defaultLog } = {}) {
  addLog('Caza oportunidades', 'Iniciando módulo Facebook Marketplace (Ofertas Locales / Trato Directo)...');

  let context;
  const collectedMap = new Map();

  try {
    context = await launchStealthContext({ headless: true, profileSubdir: 'fb-marketplace' });
    const pages = context.pages();
    const page = pages[0] || await context.newPage();

    // Inyectar cookies guardadas (p. ej. exportadas desde Firefox) antes de navegar
    if (fs.existsSync(FB_COOKIES_FILE)) {
      try {
        const savedCookies = JSON.parse(fs.readFileSync(FB_COOKIES_FILE, 'utf-8'));
        if (Array.isArray(savedCookies) && savedCookies.length > 0) {
          await context.addCookies(savedCookies).catch(() => {});
        }
      } catch {
        // Ignorar archivo de cookies corrupto
      }
    }

    // Verificar si hay cookie c_user activa en el perfil
    const fbCookies = await context.cookies('https://www.facebook.com').catch(() => []);
    const cUser = fbCookies.find(c => c.name === 'c_user');
    if (cUser) {
      saveFacebookSession({
        connected: true,
        userId: cUser.value,
        method: fs.existsSync(FB_COOKIES_FILE) ? 'firefox-cookies' : 'browser-profile',
        updatedAt: new Date().toISOString()
      });
    }

    // Interceptar respuestas de GraphQL y scripts JSON
    let currentQueryMeta = FB_SEARCH_QUERIES[0];

    page.on('response', async (response) => {
      try {
        const url = response.url();
        if (url.includes('/api/graphql/')) {
          const text = await response.text();
          // Facebook a veces envía múltiples objetos JSON separados por línea
          const lines = text.split('\n').filter(Boolean);
          for (const line of lines) {
            try {
              const json = JSON.parse(line);
              const nodes = extractNodesFromGraphQLJson(json);
              for (const n of nodes) {
                if (!collectedMap.has(n.id)) {
                  collectedMap.set(n.id, { ...n, meta: currentQueryMeta });
                }
              }
            } catch {
              // Ignorar líneas que no sean JSON válido
            }
          }
        }
      } catch {
        // Ignorar respuestas canceladas
      }
    });

    for (const qMeta of FB_SEARCH_QUERIES) {
      currentQueryMeta = qMeta;
      const searchUrl = `https://www.facebook.com/marketplace/monterrey/search?query=${encodeURIComponent(
        qMeta.query
      )}&sortBy=creation_time_descend&exact=false`;

      try {
        await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 18000 });
        await page.waitForTimeout(2000);

        // Extraer cualquier JSON Relay embebido en el HTML inicial
        const embeddedNodes = await page.evaluate(() => {
          const scripts = Array.from(document.querySelectorAll('script[type="application/json"]'));
          return scripts.map(s => s.textContent).filter(t => t && t.includes('marketplace_listing_title'));
        });

        for (const rawJson of embeddedNodes) {
          try {
            const parsed = JSON.parse(rawJson);
            const nodes = extractNodesFromGraphQLJson(parsed);
            for (const n of nodes) {
              if (!collectedMap.has(n.id)) {
                collectedMap.set(n.id, { ...n, meta: qMeta });
              }
            }
          } catch {}
        }

        // Fallback DOM: extraer tarjetas visibles de /marketplace/item/XXXX
        const domCards = await page.evaluate(() => {
          const anchors = Array.from(document.querySelectorAll('a[href*="/marketplace/item/"]'));
          return anchors.map(a => {
            const href = a.getAttribute('href') || '';
            const idMatch = href.match(/\/marketplace\/item\/(\d+)/);
            const textLines = (a.innerText || '')
              .split('\n')
              .map(l => l.trim())
              .filter(Boolean);
            return {
              id: idMatch ? idMatch[1] : '',
              href,
              textLines
            };
          }).filter(item => item.id && item.textLines.length >= 2);
        });

        for (const card of domCards) {
          if (collectedMap.has(card.id)) continue;
          const priceLine = card.textLines.find(l => /\$/.test(l)) || '';
          const price = parseInt(priceLine.replace(/[^0-9]/g, ''), 10) || 0;
          const title = card.textLines.find(l => !/\$/.test(l) && l.length > 6) || card.textLines[0];
          const location = card.textLines[card.textLines.length - 1] || 'Santiago, Nuevo León';
          if (title && price > 0) {
            collectedMap.set(card.id, {
              id: card.id,
              title,
              price,
              location,
              sellerName: '',
              description: card.textLines.join(' · '),
              meta: qMeta
            });
          }
        }

        // Scroll suave para disparar un lote adicional de GraphQL
        await page.mouse.wheel(0, 1400);
        await page.waitForTimeout(1200);
      } catch (innerErr) {
        addLog('Caza oportunidades', `FB Marketplace aviso en "${qMeta.query}": ${innerErr.message}`);
      }
    }

    const rawListings = Array.from(collectedMap.values());
    if (rawListings.length === 0) {
      if (!cUser) {
        saveFacebookSession({ connected: false, userId: null, updatedAt: new Date().toISOString() });
        addLog(
          'Caza oportunidades',
          'FB Marketplace: Sin sesión autenticada. Pulsa "Conectar Sesión FB Marketplace" (o ejecuta npm run fb:setup) para iniciar sesión 1 vez.'
        );
      } else {
        addLog(
          'Caza oportunidades',
          'FB Marketplace: Sesión detectada pero no se capturaron listados en esta consulta.'
        );
      }
      return [];
    }

    // Filtrar y transformar al contrato de Agency OS
    const formatted = [];
    for (const item of rawListings) {
      // Filtrar anuncios irrelevantes o con precios simbólicos ($1, $123, etc.)
      if (item.price < 2500) continue;

      const combinedText = `${item.title} ${item.description} ${item.location}`;
      // Verificar que esté relacionado con Santiago o el corredor Carretera Nacional
      if (!/santiago|cercado|rodr[ií]guez|boca|cieneguilla|cavazos|[aá]lamo|barro|uro|misiones|cristalinas|san\s+javier|carretera\s+nacional/i.test(combinedText)) {
        continue;
      }

      const operation = detectOperationType(item.title, item.description, item.meta?.operation, item.price);
      const type = detectPropertyType(item.title, item.description, item.meta?.categoryHint);
      const zone = normalizeSantiagoZone(item.location, item.title, item.description);
      const metrics = extractPropertyMetrics(combinedText, {
        area_m2: type === 'Terreno' ? 250 : type === 'Casa' ? 140 : 75,
        bedrooms: type === 'Terreno' || type === 'Comercial' ? 0 : 2,
        bathrooms: type === 'Terreno' ? 0 : 1
      });
      const seller_type = classifySellerType({
        title: item.title,
        description: item.description,
        sellerName: item.sellerName,
        source: 'Facebook Marketplace'
      });

      formatted.push({
        id: `STG-FB-${item.id.slice(-6)}`,
        title: item.title,
        zone,
        price: item.price,
        area_m2: metrics.area_m2,
        bedrooms: metrics.bedrooms,
        bathrooms: metrics.bathrooms,
        type,
        operation,
        seller_type,
        amenities: [
          seller_type === 'directo' ? 'Trato Directo' : 'Inmobiliaria',
          `Operación: ${operation}`
        ],
        status: 'available',
        opportunity_score: 85,
        link: `https://www.facebook.com/marketplace/item/${item.id}/`,
        phone: metrics.phone,
        source: 'Facebook Marketplace'
      });
    }

    addLog('Caza oportunidades', `FB Marketplace: ${formatted.length} propiedades locales procesadas.`);
    return formatted;
  } catch (err) {
    addLog('Caza oportunidades', `Error en módulo FB Marketplace: ${err.message}`);
    return [];
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
  }
}

/**
 * Abre una ventana visible de Chrome/Edge con el perfil persistente para que el usuario
 * inicie sesión manualmente 1 vez en Facebook Marketplace (resolviendo 2FA si aplica).
 * Monitorea la cookie `c_user` y cierra el contexto completo al cerrarse la pestaña.
 */
export async function openFacebookLoginSession({ addLog = defaultLog } = {}) {
  isOpeningLoginWindow = true;
  try {
    if (loginWindowContext) {
      const prev = loginWindowContext;
      loginWindowContext = null;
      await prev.close().catch(() => {});
    }

    const context = await launchStealthContext({ headless: false, profileSubdir: 'fb-marketplace' });
    loginWindowContext = context;
    isOpeningLoginWindow = false;
    addLog('Sistema', '🌐 Navegador iniciado. Cargando facebook.com/marketplace...');

    const pages = context.pages();
    const page = pages[0] || await context.newPage();
    for (let i = 1; i < pages.length; i++) {
      await pages[i].close().catch(() => {});
    }

    let notifiedAuthenticated = false;
    const checkCookiesAndPersist = async () => {
      try {
        const cookies = await context.cookies('https://www.facebook.com');
        const cUser = cookies.find(c => c.name === 'c_user');
        if (cUser) {
          saveFacebookSession({
            connected: true,
            userId: cUser.value,
            method: 'browser-profile',
            updatedAt: new Date().toISOString()
          });
          if (!notifiedAuthenticated) {
            notifiedAuthenticated = true;
            addLog(
              'Sistema',
              '✅ Cuenta de Facebook detectada como autenticada (c_user). Ya puedes cerrar la ventana o dejar que el scraper la use.'
            );
          }
        }
      } catch {
        // El contexto pudo haberse cerrado durante la consulta
      }
    };

    const pollTimer = setInterval(checkCookiesAndPersist, 2000);

    page.on('close', async () => {
      clearInterval(pollTimer);
      await checkCookiesAndPersist();
      await context.close().catch(() => {});
    });

    context.on('close', () => {
      clearInterval(pollTimer);
      if (loginWindowContext === context) {
        loginWindowContext = null;
      }
    });

    await page.goto('https://www.facebook.com/marketplace/monterrey/propertyrentals', {
      waitUntil: 'domcontentloaded',
      timeout: 25000
    });
    await page.bringToFront().catch(() => {});
    addLog(
      'Sistema',
      '⏳ Ventana lista en facebook.com/marketplace. Inicia sesión en la ventana de Chrome/Edge (si no aparece en tu barra de tareas porque el servidor corre en segundo plano, usa la opción "Vincular desde Firefox" en el botón de conexión).'
    );
    await checkCookiesAndPersist();

    return context;
  } catch (err) {
    isOpeningLoginWindow = false;
    throw err;
  }
}

/**
 * Cierra manualmente cualquier ventana de login abierta y libera el perfil fb-marketplace.
 */
export async function closeFacebookLoginSession({ addLog = defaultLog } = {}) {
  isOpeningLoginWindow = false;
  if (loginWindowContext) {
    const prev = loginWindowContext;
    loginWindowContext = null;
    await prev.close().catch(() => {});
  }
  await cleanupOrphanedProfileProcesses(
    'fb-marketplace',
    path.join(BROWSER_PROFILE_DIR, 'fb-marketplace')
  );
  addLog('Sistema', '🔒 Ventana de login de Facebook Marketplace cerrada y perfil liberado.');
  return checkFacebookSessionStatus();
}
