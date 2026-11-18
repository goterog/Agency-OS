/**
 * Utilidades de enriquecimiento, clasificación (Trato Directo vs. Inmobiliaria),
 * extracción desde texto libre y cálculo de Opportunity Score v2 para Santiago, N.L.
 */

const SANTIAGO_SUBZONES = [
  { pattern: /el\s+cercado/i, name: 'El Cercado, Santiago' },
  { pattern: /los\s+rodr[ií]guez/i, name: 'Los Rodríguez, Santiago' },
  { pattern: /(?:presa\s+)?la\s+boca|congregaci[oó]n\s+la\s+boca/i, name: 'La Boca, Santiago' },
  { pattern: /la\s+cieneguilla|cieneguilla/i, name: 'La Cieneguilla, Santiago' },
  { pattern: /los\s+cavazos/i, name: 'Los Cavazos, Santiago' },
  { pattern: /san\s+pedro\s+[aá]lamo|el\s+[aá]lamo/i, name: 'El Álamo, Santiago' },
  { pattern: /el\s+barro/i, name: 'El Barro, Santiago' },
  { pattern: /el\s+uro/i, name: 'El Uro, Carretera Nacional' },
  { pattern: /san\s+javier/i, name: 'San Javier, Santiago' },
  { pattern: /san\s+francisco/i, name: 'San Francisco, Santiago' },
  { pattern: /villas?\s+del\s+rosario/i, name: 'Villas del Rosario, Santiago' },
  { pattern: /las\s+cristalinas/i, name: 'Las Cristalinas, Santiago' },
  { pattern: /portal\s+de\s+santiago/i, name: 'Portal de Santiago' },
  { pattern: /el\s+cerrito/i, name: 'El Cerrito, Santiago' },
  { pattern: /las\s+misiones/i, name: 'Las Misiones, Santiago' },
  { pattern: /santiago\s+centro|centro\s+de\s+santiago|villa\s+de\s+santiago/i, name: 'Santiago Centro, N.L.' }
];

const AGENCY_PATTERNS = /\b(inmobiliaria|bienes\s+ra[ií]ces|asesor(?:es|a)?\s+inmobiliari|remax|re\/max|century\s*21|century21|c21|keller\s+williams|coldwell|realty|real\s+estate|br[oó]ker|corporativo\s+inmobiliario|grupo\s+inmobiliario|inmuebla|realtors|rednorte|yansa|via\s+select|iadmexico|hassaf)\b/i;

const DIRECT_OWNER_PATTERNS = /\b(trato\s+directo|due[ñn]o\s+directo|particular|sin\s+intermediarios|sin\s+comisi[oó]n|directo\s+con\s+due[ñn]o|propietario)\b/i;

/**
 * Clasifica el tipo de inmueble a partir del título, descripción o categoría del portal.
 */
export function detectPropertyType(title = '', description = '', categoryHint = '') {
  const combined = `${categoryHint} ${title} ${description}`.toLowerCase();

  if (/\b(terreno|lote|predio|hect[aá]rea|campestre\s+terreno|macrolote|solar)\b/i.test(combined)) {
    return 'Terreno';
  }
  if (/\b(local|comercial|bodega|oficina|consultorio|plaza|nave\s+industrial|isla\s+comercial)\b/i.test(combined)) {
    return 'Comercial';
  }
  if (/\b(departamento|depto|depa|loft|estudio|studio|penthouse|suite\s+amueblada|cuarto\s+independiente)\b/i.test(combined)) {
    return 'Departamento';
  }
  return 'Casa';
}

/**
 * Detecta el tipo de operación ('Renta' o 'Venta') desde precio, título, pista de URL o descripción.
 * Si price >= 650000, clasifica siempre como 'Venta' para evitar que ventas mal publicadas distorsionen medianas de renta.
 */
export function detectOperationType(title = '', description = '', operationHint = '', price = 0) {
  if (price >= 650000) {
    return 'Venta';
  }

  const titleLower = String(title || '').toLowerCase();
  if (/\b(venta|vendo|se\s+vende|en\s+venta|pre\s*-?venta|remate|escritura)\b/i.test(titleLower)) {
    return 'Venta';
  }
  if (/\b(renta|rento|se\s+renta|en\s+renta|mensual|por\s+mes|alquiler)\b/i.test(titleLower)) {
    return 'Renta';
  }

  if (operationHint === 'Venta' || operationHint === 'Renta') {
    return operationHint;
  }

  const descLower = String(description || '').toLowerCase();
  if (/\b(venta|vendo|se\s+vende|en\s+venta|remate|oportunidad\s+de\s+inversi[oó]n|escritura)\b/i.test(descLower)) {
    return 'Venta';
  }
  if (/\b(renta|rento|se\s+renta|en\s+renta|mensual|por\s+mes|alquiler)\b/i.test(descLower)) {
    return 'Renta';
  }

  return 'Renta';
}

/**
 * Normaliza la sub-zona dentro de Santiago, N.L.
 */
export function normalizeSantiagoZone(rawZone = '', title = '', description = '') {
  const combined = `${title} ${rawZone} ${description}`;
  for (const sub of SANTIAGO_SUBZONES) {
    if (sub.pattern.test(combined)) {
      return sub.name;
    }
  }
  const cleaned = (rawZone || '').trim().replace(/\s+/g, ' ');
  if (cleaned && cleaned.length > 3 && !/^nuevo\s+le[oó]n$/i.test(cleaned)) {
    return cleaned;
  }
  return 'Santiago, Nuevo León';
}

/**
 * Extrae superficie (m²), recámaras, baños y teléfono desde texto libre (útil en FB Marketplace y ML).
 */
export function extractPropertyMetrics(text = '', defaults = {}) {
  const clean = text.replace(/\s+/g, ' ');

  // Superficie en m² (ej. "150 m2", "200m²", "terreno de 10x20", "300 mts2")
  let area_m2 = defaults.area_m2 || 0;
  if (!area_m2) {
    const m2Match = clean.match(/(\d[\d,.]*)\s*(?:m2|m²|mts2|mts²|metros\s+cuadrados)/i);
    if (m2Match) {
      const parsed = parseFloat(m2Match[1].replace(/,/g, ''));
      if (parsed >= 15 && parsed <= 100000) area_m2 = Math.round(parsed);
    } else {
      const dimMatch = clean.match(/\b(\d{1,3})\s*[xX×]\s*(\d{1,3})\s*(?:m|mts|metros)?\b/);
      if (dimMatch) {
        const calc = parseInt(dimMatch[1], 10) * parseInt(dimMatch[2], 10);
        if (calc >= 30 && calc <= 50000) area_m2 = calc;
      }
    }
  }

  // Recámaras
  let bedrooms = defaults.bedrooms ?? 0;
  if (!bedrooms) {
    const bedMatch = clean.match(/(\d)\s*(?:rec[aá]maras?|rec\b|habitaciones?|cuartos?|dormitorios?)/i);
    if (bedMatch) bedrooms = parseInt(bedMatch[1], 10);
  }

  // Baños
  let bathrooms = defaults.bathrooms ?? 0;
  if (!bathrooms) {
    const bathMatch = clean.match(/(\d(?:\.5)?)\s*(?:ba[ñn]os?|sanitarios?|wc\b)/i);
    if (bathMatch) bathrooms = Math.round(parseFloat(bathMatch[1]));
  }

  // Teléfono local / WhatsApp (10 dígitos en México, ej. 81 1234 5678 o 818-234-5678)
  let phone = defaults.phone && defaults.phone !== 'Sin teléfono' ? defaults.phone : '';
  if (!phone) {
    const phoneMatch = clean.match(/(?:\+?52\s*)?\b(81[\s.-]?\d{4}[\s.-]?\d{4}|\d{3}[\s.-]\d{3}[\s.-]\d{4})\b/);
    if (phoneMatch) {
      phone = phoneMatch[1].trim();
    }
  }

  return {
    area_m2,
    bedrooms,
    bathrooms,
    phone: phone || 'Sin teléfono'
  };
}

/**
 * Clasifica si el anuncio proviene de Trato Directo (particular/dueño) o Inmobiliaria.
 */
export function classifySellerType({
  title = '',
  description = '',
  sellerName = '',
  sellerType = '',
  agencyName = '',
  sellerListingsCount = null,
  source = ''
}) {
  const combinedText = `${title} ${description} ${sellerName} ${agencyName}`;

  // 1. Si menciona explícitamente trato directo / dueño directo
  if (DIRECT_OWNER_PATTERNS.test(combinedText)) {
    return 'directo';
  }

  // 2. Si el nombre de la agencia o el texto tiene marcas claras de inmobiliaria
  if (AGENCY_PATTERNS.test(combinedText)) {
    return 'inmobiliaria';
  }

  // 3. Si es Facebook Marketplace sin señales de agencia, se clasifica como trato directo
  if (source === 'Facebook Marketplace') {
    if (typeof sellerListingsCount === 'number' && sellerListingsCount > 2) {
      return 'inmobiliaria';
    }
    return 'directo';
  }

  // 4. Si viene de un portal (Mercado Libre o Lamudi)
  if (source === 'Mercado Libre' || source === 'Lamudi') {
    if (sellerType === 'Person') {
      return 'directo';
    }
    if (sellerType === 'Organization') {
      return 'inmobiliaria';
    }
    if (typeof sellerListingsCount === 'number' && sellerListingsCount > 1) {
      return 'inmobiliaria';
    }
    if (agencyName && agencyName !== 'Publicación Directa' && agencyName !== 'Publicación ML') {
      return 'inmobiliaria';
    }
    if (sellerName) {
      return 'inmobiliaria';
    }
    // En portales profesionales sin mención explícita de trato directo, clasificar como inmobiliaria
    return 'inmobiliaria';
  }

  if (typeof sellerListingsCount === 'number') {
    return sellerListingsCount <= 2 ? 'directo' : 'inmobiliaria';
  }

  if (agencyName && agencyName !== 'Publicación Directa' && agencyName !== 'Publicación ML') {
    return 'inmobiliaria';
  }

  return 'directo';
}

/**
 * Limpia URLs de rastreo para evitar duplicados (especialmente en Mercado Libre y FB Marketplace).
 */
export function normalizeListingUrl(url = '') {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    // En Mercado Libre el ID único MLM-XXXX está en el pathname
    const mlmMatch = parsed.pathname.match(/(MLM-?\d+)/i);
    if (mlmMatch) {
      return `ml:${mlmMatch[1].toUpperCase().replace('-', '')}`;
    }
    // En Facebook Marketplace el ID único está en /marketplace/item/XXXX/
    const fbMatch = parsed.pathname.match(/\/marketplace\/item\/(\d+)/i);
    if (fbMatch) {
      return `fb:${fbMatch[1]}`;
    }
    return `${parsed.origin}${parsed.pathname}`.toLowerCase();
  } catch {
    return url.split('#')[0].split('?')[0].toLowerCase();
  }
}

/**
 * Deduplica propiedades combinando clave de URL limpia y huella (operación + tipo + precio + título).
 */
export function deduplicateProperties(properties = []) {
  const seenUrls = new Set();
  const seenFingerprints = new Set();
  const unique = [];

  for (const prop of properties) {
    const urlKey = normalizeListingUrl(prop.link);
    const normTitle = (prop.title || '')
      .toLowerCase()
      .replace(/[^a-z0-9áéíóúñ]/g, '')
      .slice(0, 28);
    const fingerprint = `${prop.operation || 'Renta'}-${prop.type || 'Casa'}-${prop.price}-${normTitle}`;

    if (urlKey && seenUrls.has(urlKey)) continue;
    if (seenFingerprints.has(fingerprint)) continue;

    if (urlKey) seenUrls.add(urlKey);
    seenFingerprints.add(fingerprint);
    unique.push(prop);
  }

  return unique;
}

/**
 * Calcula la mediana de un arreglo numérico.
 */
function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Calcula Opportunity Score v2 comparando cada propiedad contra la mediana de su (operation, type)
 * y otorgando un bono real a las ofertas de Trato Directo.
 */
export function calculateOpportunityScores(properties = []) {
  // Agrupar precios y precios/m² por (operation + type)
  const groups = {};
  for (const p of properties) {
    const key = `${p.operation || 'Renta'}:${p.type || 'Casa'}`;
    if (!groups[key]) groups[key] = { prices: [], ppm2s: [] };
    if (p.price > 0) groups[key].prices.push(p.price);
    if (p.price > 0 && p.area_m2 > 0) groups[key].ppm2s.push(p.price / p.area_m2);
  }

  const medians = {};
  for (const [key, val] of Object.entries(groups)) {
    medians[key] = {
      price: median(val.prices) || 18000,
      ppm2: median(val.ppm2s) || 120
    };
  }

  return properties.map(p => {
    const key = `${p.operation || 'Renta'}:${p.type || 'Casa'}`;
    const ref = medians[key] || { price: 18000, ppm2: 120 };

    let score = 62;

    // 1. Descuento respecto al precio mediano de su categoría
    if (p.price > 0 && ref.price > 0) {
      const ratio = (ref.price - p.price) / ref.price; // positivo si es más barato que la mediana
      score += Math.round(Math.max(-18, Math.min(22, ratio * 35)));
    }

    // 2. Descuento respecto al precio por m² mediano de su categoría
    if (p.price > 0 && p.area_m2 > 0 && ref.ppm2 > 0) {
      const ppm2 = p.price / p.area_m2;
      const ratioM2 = (ref.ppm2 - ppm2) / ref.ppm2;
      score += Math.round(Math.max(-10, Math.min(14, ratioM2 * 25)));
    }

    // 3. Bono por Trato Directo (dueño directo / sin comisión de agencia)
    if (p.seller_type === 'directo') {
      score += 10;
    }

    // 4. Bono por tener teléfono directo o enlace verificable
    if (p.phone && p.phone !== 'Sin teléfono') {
      score += 3;
    }

    const clamped = Math.max(45, Math.min(98, score));
    return {
      ...p,
      opportunity_score: clamped
    };
  });
}
