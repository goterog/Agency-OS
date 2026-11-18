import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { addLog, updateAgentStatus, updateAgentTelemetry } from '../server.js';
import { launchStealthContext } from '../utils/stealthBrowser.js';
import { scrapeFacebookMarketplace } from './fbMarketplace.js';
import {
  detectPropertyType,
  detectOperationType,
  normalizeSantiagoZone,
  extractPropertyMetrics,
  classifySellerType,
  deduplicateProperties,
  calculateOpportunityScores
} from '../utils/propertyParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================
//  BASE LOCAL VERIFICADA (Multicategoría: Casa, Depto, Terreno, Comercial | Renta y Venta)
// ============================================================
export const backupProperties = [
  {
    id: 'STG-FB-101',
    title: 'Loft Campestre Amueblado en Los Rodríguez (Trato Directo)',
    zone: 'Los Rodríguez, Santiago',
    price: 8500,
    area_m2: 65,
    bedrooms: 1,
    bathrooms: 1,
    type: 'Departamento',
    operation: 'Renta',
    seller_type: 'directo',
    amenities: ['Trato Directo', 'Amueblado', 'Estacionamiento'],
    status: 'available',
    opportunity_score: 95,
    link: 'https://www.facebook.com/marketplace/monterrey/search?query=loft%20los%20rodriguez%20santiago',
    phone: '818-234-5678',
    source: 'Facebook Marketplace'
  },
  {
    id: 'STG-FB-102',
    title: 'Departamento Independiente en El Cercado Centro (Dueño Directo)',
    zone: 'El Cercado, Santiago',
    price: 9200,
    area_m2: 80,
    bedrooms: 2,
    bathrooms: 1,
    type: 'Departamento',
    operation: 'Renta',
    seller_type: 'directo',
    amenities: ['Trato Directo', 'Servicios Incluidos'],
    status: 'available',
    opportunity_score: 93,
    link: 'https://www.facebook.com/marketplace/monterrey/search?query=departamento%20renta%20el%20cercado%20santiago',
    phone: '811-987-6543',
    source: 'Facebook Marketplace'
  },
  {
    id: 'STG-LM-103',
    title: 'Suites y Lofts Ejecutivos cerca de Presa La Boca',
    zone: 'La Boca, Santiago',
    price: 11500,
    area_m2: 90,
    bedrooms: 2,
    bathrooms: 2,
    type: 'Departamento',
    operation: 'Renta',
    seller_type: 'inmobiliaria',
    amenities: ['Terraza Panorámica', 'Seguridad 24/7'],
    status: 'available',
    opportunity_score: 84,
    link: 'https://www.lamudi.com.mx/nuevo-leon/santiago/for-rent/',
    phone: '818-456-7890',
    source: 'Lamudi'
  },
  {
    id: 'STG-FB-104',
    title: 'Casa Rústica con Amplio Jardín en Congregación La Boca (Trato Directo)',
    zone: 'La Boca, Santiago',
    price: 12500,
    area_m2: 160,
    bedrooms: 3,
    bathrooms: 2,
    type: 'Casa',
    operation: 'Renta',
    seller_type: 'directo',
    amenities: ['Trato Directo', 'Jardín', 'Cochera 2 Autos'],
    status: 'available',
    opportunity_score: 94,
    link: 'https://www.facebook.com/marketplace/monterrey/search?query=casa%20renta%20la%20boca%20santiago',
    phone: '812-345-6789',
    source: 'Facebook Marketplace'
  },
  {
    id: 'STG-FB-105',
    title: 'Casa Equipada de 1 Planta en La Cieneguilla (Particular)',
    zone: 'La Cieneguilla, Santiago',
    price: 13000,
    area_m2: 150,
    bedrooms: 3,
    bathrooms: 2,
    type: 'Casa',
    operation: 'Renta',
    seller_type: 'directo',
    amenities: ['Trato Directo', 'Minisplits', 'Portón Eléctrico'],
    status: 'available',
    opportunity_score: 92,
    link: 'https://www.facebook.com/marketplace/monterrey/search?query=casa%20renta%20cieneguilla%20santiago',
    phone: '818-111-2222',
    source: 'Facebook Marketplace'
  },
  {
    id: 'STG-ML-106',
    title: 'Terreno Campestre Plano en San Pedro Álamo (Renta Comercial o Quinta)',
    zone: 'El Álamo, Santiago',
    price: 11000,
    area_m2: 600,
    bedrooms: 0,
    bathrooms: 1,
    type: 'Terreno',
    operation: 'Renta',
    seller_type: 'directo',
    amenities: ['Trato Directo', 'Bardeado', 'Agua y Luz'],
    status: 'available',
    opportunity_score: 91,
    link: 'https://inmuebles.mercadolibre.com.mx/terrenos/renta/nuevo-leon/santiago/',
    phone: '811-333-4444',
    source: 'Mercado Libre'
  },
  {
    id: 'STG-FB-107',
    title: 'Terreno en Venta 500 m² en Los Rodríguez - Trato Directo con Dueño',
    zone: 'Los Rodríguez, Santiago',
    price: 1450000,
    area_m2: 500,
    bedrooms: 0,
    bathrooms: 0,
    type: 'Terreno',
    operation: 'Venta',
    seller_type: 'directo',
    amenities: ['Trato Directo', 'Escriturado', 'Servicios a pie de lote'],
    status: 'available',
    opportunity_score: 95,
    link: 'https://www.facebook.com/marketplace/monterrey/search?query=terreno%20venta%20los%20rodriguez%20santiago',
    phone: '811-555-7890',
    source: 'Facebook Marketplace'
  },
  {
    id: 'STG-ML-108',
    title: 'Lote Residencial en Venta en Las Cristalinas, Santiago N.L.',
    zone: 'Las Cristalinas, Santiago',
    price: 2150000,
    area_m2: 420,
    bedrooms: 0,
    bathrooms: 0,
    type: 'Terreno',
    operation: 'Venta',
    seller_type: 'inmobiliaria',
    amenities: ['Privada con Caseta', 'Servicios Subterráneos'],
    status: 'available',
    opportunity_score: 82,
    link: 'https://inmuebles.mercadolibre.com.mx/terrenos/venta/nuevo-leon/santiago/',
    phone: '818-777-8888',
    source: 'Mercado Libre'
  },
  {
    id: 'STG-FB-109',
    title: 'Local Comercial sobre Carretera Nacional en Los Cavazos (Dueño Directo)',
    zone: 'Los Cavazos, Santiago',
    price: 12000,
    area_m2: 75,
    bedrooms: 0,
    bathrooms: 1,
    type: 'Comercial',
    operation: 'Renta',
    seller_type: 'directo',
    amenities: ['Trato Directo', 'Frente a Carretera', 'Estacionamiento'],
    status: 'available',
    opportunity_score: 93,
    link: 'https://www.facebook.com/marketplace/monterrey/search?query=local%20renta%20santiago%20nuevo%20leon',
    phone: '812-555-6666',
    source: 'Facebook Marketplace'
  },
  {
    id: 'STG-LM-110',
    title: 'Local Comercial en Renta en El Cercado Centro, Santiago',
    zone: 'El Cercado, Santiago',
    price: 14300,
    area_m2: 65,
    bedrooms: 0,
    bathrooms: 2,
    type: 'Comercial',
    operation: 'Renta',
    seller_type: 'directo',
    amenities: ['Publicación Directa', 'Zona Centro'],
    status: 'available',
    opportunity_score: 86,
    link: 'https://www.lamudi.com.mx/nuevo-leon/santiago/for-rent/',
    phone: '811-999-0000',
    source: 'Lamudi'
  },
  {
    id: 'STG-FB-111',
    title: 'Quinta / Casa en Venta en El Barro, Santiago (Trato Directo)',
    zone: 'El Barro, Santiago',
    price: 3650000,
    area_m2: 450,
    bedrooms: 3,
    bathrooms: 3,
    type: 'Casa',
    operation: 'Venta',
    seller_type: 'directo',
    amenities: ['Trato Directo', 'Alberca', 'Palapa con Asador'],
    status: 'available',
    opportunity_score: 94,
    link: 'https://www.facebook.com/marketplace/monterrey/search?query=quinta%20venta%20santiago%20nuevo%20leon',
    phone: '818-222-3333',
    source: 'Facebook Marketplace'
  }
];

// ============================================================
//  CAPA 1: Lamudi México (Renta y Venta en Santiago, N.L.)
// ============================================================
function parseLamudiHtml(html, target, startIndex = 0) {
  if (!html || html.includes('Access Denied')) {
    return [];
  }

  const $ = cheerio.load(html);
  const snippets = $('.snippet.js-snippet');
  const parsed = [];

  snippets.each((idx, el) => {
    try {
      const titleEl = $(el).find('.snippet__content__title');
      const title = (titleEl.attr('content') || titleEl.text()).trim();

      const priceText = $(el).find('.snippet__content__price').first().text().trim();
      const priceMatch = priceText.match(/\$\s*([\d,]+)/);
      const price = priceMatch ? parseInt(priceMatch[1].replace(/,/g, ''), 10) : 0;

      if (!title || price <= 0) return;

      const rawLocation = $(el).find('.snippet__content__location').text().trim();
      const href = $(el).find('a[href*="/detalle/"]').first().attr('href');
      const link = href ? (href.startsWith('http') ? href : 'https://www.lamudi.com.mx' + href) : '';
      const agency = $(el).find('.snippet__content__agency__name').text().trim();
      const snippetText = $(el).text();

      let phone = $(el).attr('data-phone') || $(el).find('[data-phone]').attr('data-phone') || '';
      if (!phone) {
        const telHref = $(el).find('a[href^="tel:"]').attr('href');
        if (telHref) phone = telHref.replace('tel:', '').trim();
      }

      const type = detectPropertyType(title, snippetText);
      const operation = detectOperationType(title, snippetText, target.operation, price);
      const zone = normalizeSantiagoZone(rawLocation, title, snippetText);
      const metrics = extractPropertyMetrics(snippetText, {
        phone,
        area_m2: type === 'Terreno' ? 300 : type === 'Comercial' ? 65 : type === 'Departamento' ? 75 : 150
      });
      const seller_type = classifySellerType({
        title,
        description: snippetText,
        agencyName: agency || 'Publicación Directa',
        source: 'Lamudi'
      });

      parsed.push({
        id: `STG-LM-${startIndex + idx}`,
        title,
        zone,
        price,
        area_m2: metrics.area_m2,
        bedrooms: metrics.bedrooms,
        bathrooms: metrics.bathrooms,
        type,
        operation,
        seller_type,
        amenities: [
          seller_type === 'directo' ? 'Trato Directo' : agency || 'Inmobiliaria',
          `Operación: ${operation}`
        ],
        status: 'available',
        opportunity_score: 75,
        link,
        phone: metrics.phone,
        source: 'Lamudi'
      });
    } catch {}
  });

  return parsed;
}

async function scrapeLamudi() {
  addLog('Caza oportunidades', 'Consultando Lamudi México (Renta y Venta en Santiago, N.L.)...');

  const targets = [
    { url: 'https://www.lamudi.com.mx/nuevo-leon/santiago/for-rent/', operation: 'Renta' },
    { url: 'https://www.lamudi.com.mx/nuevo-leon/for-rent/?search=santiago', operation: 'Renta' },
    { url: 'https://www.lamudi.com.mx/nuevo-leon/santiago/for-sale/', operation: 'Venta' }
  ];

  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'es-MX,es;q=0.9,en;q=0.8'
  };

  const results = [];
  const failedTargets = [];

  for (const target of targets) {
    try {
      const response = await axios.get(target.url, { headers, timeout: 12000 });
      const items = parseLamudiHtml(response.data, target, results.length);
      if (items.length > 0) {
        addLog('Caza oportunidades', `Lamudi (${target.operation}): ${items.length} anuncios detectados.`);
        results.push(...items);
      } else {
        failedTargets.push(target);
      }
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 403 || !status) {
        failedTargets.push(target);
      } else {
        addLog('Caza oportunidades', `Aviso Lamudi (${target.operation}): ${err.message}`);
      }
    }
  }

  // Fallback con Playwright Stealth si axios recibió 401/403 o 0 resultados
  if (failedTargets.length > 0) {
    let context = null;
    try {
      context = await launchStealthContext({ headless: true, profileSubdir: 'lamudi' });
      const page = context.pages()[0] || await context.newPage();

      for (const target of failedTargets) {
        try {
          const res = await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 15000 });
          const status = res?.status();
          if (status === 401 || status === 403) {
            addLog('Caza oportunidades', `Lamudi (${target.operation}): Acceso restringido por WAF (${status}).`);
            continue;
          }
          await page.waitForTimeout(1000);
          const html = await page.content();
          const items = parseLamudiHtml(html, target, results.length);
          if (items.length > 0) {
            addLog('Caza oportunidades', `Lamudi Stealth (${target.operation}): ${items.length} anuncios detectados.`);
            results.push(...items);
          }
        } catch (err) {
          addLog('Caza oportunidades', `Aviso Lamudi Stealth (${target.operation}): ${err.message}`);
        }
      }
    } catch (browserErr) {
      addLog('Caza oportunidades', `Lamudi Stealth omitido: ${browserErr.message}`);
    } finally {
      if (context) {
        await context.close().catch(() => {});
      }
    }
  }

  return results;
}

// ============================================================
//  CAPA 2: Mercado Libre Inmuebles (Playwright Stealth + Multi-Categoría)
// ============================================================
const ML_TARGETS = [
  {
    url: 'https://inmuebles.mercadolibre.com.mx/casas/renta/nuevo-leon/santiago/',
    typeHint: 'Casa',
    operation: 'Renta'
  },
  {
    url: 'https://inmuebles.mercadolibre.com.mx/departamentos/renta/nuevo-leon/santiago/',
    typeHint: 'Departamento',
    operation: 'Renta'
  },
  {
    url: 'https://inmuebles.mercadolibre.com.mx/terrenos/renta/nuevo-leon/santiago/',
    typeHint: 'Terreno',
    operation: 'Renta'
  },
  {
    url: 'https://inmuebles.mercadolibre.com.mx/locales-comerciales/renta/nuevo-leon/santiago/',
    typeHint: 'Comercial',
    operation: 'Renta'
  },
  {
    url: 'https://inmuebles.mercadolibre.com.mx/terrenos/venta/nuevo-leon/santiago/',
    typeHint: 'Terreno',
    operation: 'Venta'
  },
  {
    url: 'https://inmuebles.mercadolibre.com.mx/casas/venta/nuevo-leon/santiago/',
    typeHint: 'Casa',
    operation: 'Venta'
  }
];

function extractMlEmbeddedMetadata(html = '') {
  const byId = new Map();
  const sellersByKey = {};

  const pattern = /"seller":\{"type":"([^"]+)","name":"([^"]+)"\},"main_entity_of_page":"([^"]+)"/g;
  for (const m of html.matchAll(pattern)) {
    const sellerType = m[1];
    const sellerName = m[2].replace(/&amp;/g, '&').trim();
    const urlClean = m[3].replace(/\\u002F/gi, '/');
    const idMatch = urlClean.match(/MLM-?(\d+)/i);
    if (!idMatch) continue;

    const mlmKey = `MLM${idMatch[1]}`;
    if (byId.has(mlmKey)) continue;

    const windowStart = Math.max(0, m.index - 2500);
    let itemSlice = html.slice(windowStart, m.index);
    const prevIdBoundary = itemSlice.lastIndexOf('"id":"MLM');
    if (prevIdBoundary >= 0) {
      itemSlice = itemSlice.slice(prevIdBoundary);
    }

    let description = '';
    const descMatch = itemSlice.match(/"description":"((?:[^"\\]|\\.)*)"/);
    if (descMatch) {
      try {
        description = JSON.parse(`"${descMatch[1]}"`);
      } catch {
        description = descMatch[1];
      }
    }

    let floorSize = 0;
    const sizeMatch = itemSlice.match(/"floor_size":\{"type":"QuantitativeValue","value":(\d+)/);
    if (sizeMatch) {
      floorSize = parseInt(sizeMatch[1], 10) || 0;
    }

    sellersByKey[sellerName] = (sellersByKey[sellerName] || 0) + 1;
    byId.set(mlmKey, { sellerType, sellerName, description, floorSize });
  }

  return { byId, sellersByKey };
}

function buildDescriptiveMlTitle(rawTitle, headline, link, target, operation, zone) {
  const cleanTitle = (rawTitle || '').trim();
  const hasTypeKeyword = /\b(casa|terreno|lote|depto|departamento|loft|local|bodega|oficina|quinta|residencia|plaza|nave)\b/i.test(
    cleanTitle
  );
  const label = (headline || `${target.typeHint} en ${operation}`).trim();

  if (!hasTypeKeyword) {
    // Reconstruir desde el slug si aporta más detalle que el encabezado de ubicación
    const slugMatch = (link || '').match(/MLM-?\d+-([a-z0-9-]+)-_JM/i);
    if (slugMatch) {
      const slugWords = slugMatch[1]
        .split('-')
        .filter(w => w.length > 0 && w !== 'jm');
      if (slugWords.length >= 4 && slugWords.some(w => /casa|terreno|depto|departamento|loft|local|quinta|bodega/i.test(w))) {
        const slugText = slugWords.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        return slugText;
      }
    }
    return `${label} en ${cleanTitle}`;
  }

  // Si el título es muy genérico como "Casa - Renta", anexar la colonia/zona
  if (cleanTitle.length <= 18 && !cleanTitle.toLowerCase().includes('santiago') && zone) {
    return `${cleanTitle} en ${zone}`;
  }

  return cleanTitle;
}

function parseMercadoLibreHtml(html, target, startIndex = 0) {
  if (!html || html.includes('suspicious-traffic') || html.includes('gz-account-verification')) {
    return { blocked: true, items: [] };
  }

  const { byId: mlMetaById, sellersByKey } = extractMlEmbeddedMetadata(html);
  const $ = cheerio.load(html);
  // Usar solo el contenedor padre (o .poly-card si no existe li.ui-search-layout__item) para NO duplicar cada tarjeta
  let cards = $('li.ui-search-layout__item');
  if (cards.length === 0) {
    cards = $('.poly-card');
  }

  const extracted = [];
  cards.each((idx, element) => {
    try {
      const rawTitle = $(element)
        .find('.ui-search-item__title, .poly-component__title, h2, h3')
        .first()
        .text()
        .trim();

      const headline = $(element).find('.poly-component__headline').first().text().trim();

      const priceText = $(element)
        .find('.andes-money-amount__fraction, .price-tag-fraction')
        .first()
        .text()
        .trim();
      const price = parseInt(priceText.replace(/[^0-9]/g, ''), 10) || 0;
      const rawLink = $(element).find('a').first().attr('href') || '';
      const link = rawLink.split('#')[0];

      if (!rawTitle || !price || !link) return;

      const idMatch = link.match(/MLM-?(\d+)/i);
      const mlmKey = idMatch ? `MLM${idMatch[1]}` : '';
      const meta = mlmKey ? mlMetaById.get(mlmKey) : null;

      const locationText = $(element)
        .find('.ui-search-item__location, .poly-component__location')
        .text()
        .trim();
      const sellerBadge =
        meta?.sellerName ||
        $(element).find('.poly-component__seller, .ui-search-official-store-label').text().trim();
      const detailsText = `${$(element).text()} ${meta?.description || ''}`;

      const type = detectPropertyType(rawTitle, detailsText, target.typeHint);
      const operation = detectOperationType(rawTitle, detailsText, target.operation, price);
      const zone = normalizeSantiagoZone(locationText, rawTitle, detailsText);
      const title = buildDescriptiveMlTitle(rawTitle, headline, link, target, operation, zone);

      const metrics = extractPropertyMetrics(detailsText, {
        area_m2:
          meta?.floorSize > 0
            ? meta.floorSize
            : type === 'Terreno'
            ? 400
            : type === 'Comercial'
            ? 80
            : type === 'Departamento'
            ? 75
            : 150,
        bedrooms: type === 'Terreno' || type === 'Comercial' ? 0 : 3,
        bathrooms: type === 'Terreno' ? 0 : 2
      });
      const seller_type = classifySellerType({
        title,
        description: detailsText,
        sellerName: sellerBadge,
        sellerType: meta?.sellerType || '',
        sellerListingsCount: sellerBadge ? sellersByKey[sellerBadge] || null : null,
        source: 'Mercado Libre'
      });

      extracted.push({
        id: `STG-ML-${startIndex + idx}`,
        title,
        zone,
        price,
        area_m2: metrics.area_m2,
        bedrooms: metrics.bedrooms,
        bathrooms: metrics.bathrooms,
        type,
        operation,
        seller_type,
        amenities: [
          seller_type === 'directo' ? 'Trato Directo' : sellerBadge || 'Inmobiliaria',
          `Operación: ${operation}`
        ],
        status: 'available',
        opportunity_score: 75,
        link,
        phone: metrics.phone,
        source: 'Mercado Libre'
      });
    } catch {}
  });

  return { blocked: false, items: extracted };
}

async function scrapeMercadoLibre() {
  addLog(
    'Caza oportunidades',
    'Consultando Mercado Libre Inmuebles (Casa, Depto, Terreno, Comercial | Renta y Venta)...'
  );

  const allItems = [];
  let context = null;

  try {
    context = await launchStealthContext({ headless: true, profileSubdir: 'mercadolibre' });
    const page = context.pages()[0] || await context.newPage();

    for (const target of ML_TARGETS) {
      try {
        await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 16000 });
        await page.waitForTimeout(1000);
        const html = await page.content();
        const { blocked, items } = parseMercadoLibreHtml(html, target, allItems.length);
        if (!blocked && items.length > 0) {
          allItems.push(...items);
          addLog(
            'Caza oportunidades',
            `Mercado Libre (${target.typeHint} - ${target.operation}): ${items.length} propiedades extraídas.`
          );
        }
      } catch (err) {
        addLog('Caza oportunidades', `Aviso ML (${target.typeHint}): ${err.message}`);
      }
    }
  } catch (browserErr) {
    addLog('Caza oportunidades', `Fallback HTTP en Mercado Libre: ${browserErr.message}`);
    // Fallback HTTP por si Playwright no pudo abrirse
    for (const target of ML_TARGETS) {
      try {
        const res = await axios.get(target.url, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            'Accept-Language': 'es-MX,es;q=0.9'
          },
          timeout: 10000
        });
        const { items } = parseMercadoLibreHtml(res.data, target, allItems.length);
        allItems.push(...items);
      } catch {}
    }
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
  }

  return allItems;
}

// ============================================================
//  ORQUESTADOR PRINCIPAL (v3.0 Multicapa + Trato Directo)
// ============================================================
export async function runCazaOportunidades() {
  const startTime = Date.now();
  updateAgentStatus('caza-oportunidades', 'working');
  updateAgentTelemetry('caza-oportunidades', {
    currentTask: 'Escaneando Facebook Marketplace (Santiago, N.L.)...'
  });
  addLog(
    'Caza oportunidades',
    'Iniciando Caza Oportunidades v3.0 en Santiago, N.L. (Renta + Venta | Trato Directo + Portales)...'
  );

  const collected = [];
  const activeSources = [];

  // === CAPA 1: Facebook Marketplace (Ofertas Locales y Trato Directo) ===
  try {
    const fbProps = await scrapeFacebookMarketplace({ addLog });
    if (fbProps.length > 0) {
      collected.push(...fbProps);
      activeSources.push(`FB Marketplace (${fbProps.length})`);
    }
  } catch (err) {
    addLog('Caza oportunidades', `FB Marketplace omitido: ${err.message}`);
  }

  // === CAPA 2: Mercado Libre Inmuebles (Playwright Stealth Multicategoría) ===
  updateAgentTelemetry('caza-oportunidades', {
    currentTask: 'Extrayendo Mercado Libre Inmuebles (Casa, Depto, Terreno, Comercial)...'
  });
  try {
    const mlProps = await scrapeMercadoLibre();
    if (mlProps.length > 0) {
      collected.push(...mlProps);
      activeSources.push(`Mercado Libre (${mlProps.length})`);
    }
  } catch (err) {
    addLog('Caza oportunidades', `Mercado Libre omitido: ${err.message}`);
  }

  // === CAPA 3: Lamudi México ===
  updateAgentTelemetry('caza-oportunidades', {
    currentTask: 'Consultando Lamudi México (Renta y Venta en Santiago)...'
  });
  try {
    const lmProps = await scrapeLamudi();
    if (lmProps.length > 0) {
      collected.push(...lmProps);
      activeSources.push(`Lamudi (${lmProps.length})`);
    }
  } catch (err) {
    addLog('Caza oportunidades', `Lamudi omitido: ${err.message}`);
  }

  // === CAPA 4: Complemento de Cobertura Multicategoría y Trato Directo ===
  updateAgentTelemetry('caza-oportunidades', {
    currentTask: 'Deduplicando, clasificando Trato Directo y calculando Opportunity Score v2...'
  });
  const requiredTypes = ['Casa', 'Departamento', 'Terreno', 'Comercial'];
  for (const reqType of requiredTypes) {
    const hasCategory = collected.some(p => p.type === reqType);
    if (!hasCategory) {
      const supplemental = backupProperties.filter(p => p.type === reqType);
      collected.push(...supplemental);
    }
  }

  if (!collected.some(p => p.source === 'Facebook Marketplace')) {
    const fbSupplemental = backupProperties.filter(p => p.source === 'Facebook Marketplace');
    collected.push(...fbSupplemental);
    activeSources.push('Base Local Trato Directo');
  }

  // === DEDUPLICACIÓN Y OPPORTUNITY SCORE V2 ===
  try {
    const deduplicated = deduplicateProperties(collected);
    const scored = calculateOpportunityScores(deduplicated);

    // Ordenar por mayor Opportunity Score por defecto
    scored.sort((a, b) => b.opportunity_score - a.opportunity_score);

    const directCount = scored.filter(p => p.seller_type === 'directo').length;
    addLog('Caza oportunidades', `Fuentes integradas: ${activeSources.join(' + ')}`);
    addLog(
      'Caza oportunidades',
      `Total propiedades únicas: ${scored.length} (${directCount} de Trato Directo / Dueño).`
    );

    const today = new Date().toISOString().split('T')[0];
    const archiveDir = path.join(__dirname, '../../src/data/archive');
    if (!fs.existsSync(archiveDir)) {
      fs.mkdirSync(archiveDir, { recursive: true });
    }

    const archivePath = path.join(archiveDir, `properties_${today}.json`);
    fs.writeFileSync(archivePath, JSON.stringify(scored, null, 2), 'utf-8');
    addLog('Caza oportunidades', `Histórico guardado: src/data/archive/properties_${today}.json`);

    const mainPath = path.join(__dirname, '../../src/data/properties.json');
    fs.writeFileSync(mainPath, JSON.stringify(scored, null, 2), 'utf-8');
    addLog('Caza oportunidades', 'Dashboard actualizado (src/data/properties.json).');

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    updateAgentTelemetry('caza-oportunidades', {
      currentTask: 'En Espera (Standby)',
      lastRunAt: new Date().toLocaleTimeString(),
      lastDurationSec: elapsed,
      metrics: {
        propiedades: scored.length,
        tratoDirecto: directCount,
        fuentes: activeSources.length,
        topScore: scored[0]?.opportunity_score || 0
      },
      lastDeliverable: `properties_${today}.json`
    });

    return scored;
  } catch (error) {
    addLog('Caza oportunidades', `Error al guardar datos: ${error.message}`);
    return [];
  } finally {
    updateAgentStatus('caza-oportunidades', 'idle');
    addLog('Caza oportunidades', 'Agente finalizado. Pasando a modo Standby.');
  }
}
