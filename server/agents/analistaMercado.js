import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { fileURLToPath } from 'url';
import { addLog, updateAgentStatus, updateAgentTelemetry, registerOutboxFile } from '../server.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Agente 2: Analista de Mercado & Valuador Inmobiliario
 * Analiza estadísticamente el dataset de propiedades en Santiago, N.L.,
 * detecta propiedades subvaluadas respecto a la mediana de su zona,
 * y genera un informe ejecutivo en server/outbox/.
 */
export async function runAnalistaMercado() {
  const startTime = Date.now();
  updateAgentStatus('analista-mercado', 'working');
  updateAgentTelemetry('analista-mercado', {
    currentTask: 'Cargando inventario activo de propiedades...'
  });
  addLog('Analista de Mercado', 'Iniciando auditoría cuantitativa del inventario en Santiago, N.L...');

  const propertiesPath = path.join(__dirname, '../../src/data/properties.json');
  if (!fs.existsSync(propertiesPath)) {
    addLog('Analista de Mercado', 'Error: No existe src/data/properties.json. Ejecuta Caza Oportunidades primero.');
    updateAgentStatus('analista-mercado', 'idle');
    return null;
  }

  try {
    const properties = JSON.parse(fs.readFileSync(propertiesPath, 'utf-8'));
    if (!Array.isArray(properties) || properties.length === 0) {
      addLog('Analista de Mercado', 'Advertencia: El inventario está vacío.');
      updateAgentStatus('analista-mercado', 'idle');
      return null;
    }

    const rentas = properties.filter(p => (p.operation || 'Renta') === 'Renta');
    const ventas = properties.filter(p => p.operation === 'Venta');
    const directos = properties.filter(p => p.seller_type === 'directo');

    addLog(
      'Analista de Mercado',
      `Inventario cargado: ${properties.length} inmuebles (${rentas.length} en Renta, ${ventas.length} en Venta, ${directos.length} de Trato Directo).`
    );

    // 1. Análisis por Sub-Zona en Santiago, N.L. (sobre Rentas para comparabilidad mensual)
    updateAgentTelemetry('analista-mercado', {
      currentTask: 'Calculando medianas de $/m² por sub-zona...'
    });

    const zoneMap = {};
    for (const p of rentas) {
      const z = p.zone || 'Santiago, Nuevo León';
      if (!zoneMap[z]) {
        zoneMap[z] = { count: 0, directCount: 0, prices: [], ppm2s: [], items: [] };
      }
      zoneMap[z].count++;
      if (p.seller_type === 'directo') zoneMap[z].directCount++;
      if (p.price > 0) zoneMap[z].prices.push(p.price);
      if (p.price > 0 && p.area_m2 > 0) {
        zoneMap[z].ppm2s.push(Math.round(p.price / p.area_m2));
      }
      zoneMap[z].items.push(p);
    }

    const zoneStats = Object.entries(zoneMap)
      .map(([zone, data]) => ({
        zone,
        count: data.count,
        directCount: data.directCount,
        medianPrice: median(data.prices),
        medianPpm2: median(data.ppm2s) || 110
      }))
      .sort((a, b) => b.count - a.count);

    for (const zs of zoneStats.slice(0, 4)) {
      addLog(
        'Analista de Mercado',
        `Zona [${zs.zone}]: ${zs.count} props | Mediana: $${zs.medianPrice.toLocaleString('es-MX')}/mes ($${zs.medianPpm2}/m²) | ${zs.directCount} Trato Directo.`
      );
    }

    // 2. Detección de Gangas / Propiedades Subvaluadas (Descuento vs. mediana zonal)
    updateAgentTelemetry('analista-mercado', {
      currentTask: 'Detectando anomalías de precio y oportunidades subvaluadas...'
    });

    const zonePpm2Lookup = Object.fromEntries(zoneStats.map(z => [z.zone, z.medianPpm2]));
    const globalMedianPpm2 = median(rentas.filter(p => p.area_m2 > 0).map(p => Math.round(p.price / p.area_m2))) || 115;

    const evaluatedRentas = rentas
      .filter(p => p.price > 0 && p.area_m2 > 0)
      .map(p => {
        const ppm2 = Math.round(p.price / p.area_m2);
        const benchmarkPpm2 = zonePpm2Lookup[p.zone] || globalMedianPpm2;
        const discountPct = Math.round(((benchmarkPpm2 - ppm2) / benchmarkPpm2) * 100);
        return {
          ...p,
          ppm2,
          benchmarkPpm2,
          discountPct
        };
      })
      .sort((a, b) => b.opportunity_score - a.opportunity_score || b.discountPct - a.discountPct);

    const topDeals = evaluatedRentas.slice(0, 5);
    if (topDeals.length > 0) {
      addLog(
        'Analista de Mercado',
        `Mejor oportunidad detectada: "${topDeals[0].title}" ($${topDeals[0].price.toLocaleString('es-MX')}/mes, $${topDeals[0].ppm2}/m², Score ${topDeals[0].opportunity_score}).`
      );
    }

    // 3. Intento opcional de enriquecimiento con LLM local (Ollama) si está corriendo en :11434
    let aiInsight = null;
    try {
      const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434/api/generate';
      const ollamaModel = process.env.OLLAMA_MODEL || 'llama3.2';
      const promptSummary = topDeals
        .slice(0, 3)
        .map(d => `- ${d.title} en ${d.zone}: $${d.price}/mes (${d.area_m2}m², ${d.seller_type})`)
        .join('\n');

      const ollamaRes = await axios.post(
        ollamaUrl,
        {
          model: ollamaModel,
          prompt: `Eres un director de inversión inmobiliaria en Santiago, Nuevo León. Resume en 3 viñetas breves por qué estas propiedades destacan hoy:\n${promptSummary}`,
          stream: false
        },
        { timeout: 3500 }
      );
      if (ollamaRes.data?.response) {
        aiInsight = ollamaRes.data.response.trim();
        addLog('Analista de Mercado', `Dictamen enriquecido con IA local (Ollama: ${ollamaModel}).`);
      }
    } catch {
      // Ollama no activo: usamos el dictamen cuantitativo determinista
    }

    // 4. Generar Entregable Markdown en server/outbox/
    updateAgentTelemetry('analista-mercado', {
      currentTask: 'Generando informe ejecutivo en Outbox...'
    });

    const today = new Date().toISOString().split('T')[0];
    const outboxDir = path.join(__dirname, '../outbox');
    if (!fs.existsSync(outboxDir)) {
      fs.mkdirSync(outboxDir, { recursive: true });
    }

    const reportFilename = `analisis_mercado_${today}.md`;
    const reportPath = path.join(outboxDir, reportFilename);

    let md = `# 📊 Informe de Inteligencia Inmobiliaria — Santiago, N.L.\n`;
    md += `**Fecha de emisión:** ${new Date().toLocaleString('es-MX')}  \n`;
    md += `**Agente responsable:** Analista de Mercado v3.0  \n\n`;
    md += `---\n\n`;
    md += `## 1. Resumen Ejecutivo del Inventario\n`;
    md += `- **Total de Propiedades Auditadas:** ${properties.length}\n`;
    md += `- **Ofertas en Renta:** ${rentas.length} | **Ofertas en Venta:** ${ventas.length}\n`;
    md += `- **Ofertas de Trato Directo (Sin comisión de agencia):** ${directos.length} (${Math.round((directos.length / properties.length) * 100)}%)\n`;
    md += `- **Mediana Global en Renta:** $${globalMedianPpm2} MXN / m²\n\n`;

    if (aiInsight) {
      md += `## 🧠 Dictamen IA (Ollama Local)\n${aiInsight}\n\n`;
    }

    md += `## 2. Radiografía por Sub-Zona (Rentas)\n\n`;
    md += `| Sub-Zona | Propiedades | Trato Directo | Renta Mediana | Mediana $/m² |\n`;
    md += `|---|---:|---:|---:|---:|\n`;
    for (const z of zoneStats) {
      md += `| **${z.zone}** | ${z.count} | ${z.directCount} | $${z.medianPrice.toLocaleString('es-MX')} MXN | $${z.medianPpm2} MXN/m² |\n`;
    }

    md += `\n## 3. Top 5 Oportunidades Subvaluadas (Renta)\n\n`;
    topDeals.forEach((d, idx) => {
      const diffLabel =
        d.discountPct > 0
          ? `${d.discountPct}% por debajo de su zona ($${d.benchmarkPpm2}/m²)`
          : `En línea con la zona ($${d.benchmarkPpm2}/m²)`;
      md += `### ${idx + 1}. ${d.title}\n`;
      md += `- **Zona:** ${d.zone} | **Tipo:** ${d.type} | **Vendedor:** ${d.seller_type === 'directo' ? '🤝 Trato Directo' : '🏢 Inmobiliaria'}\n`;
      md += `- **Precio:** $${d.price.toLocaleString('es-MX')} MXN/mes (${d.area_m2} m² → **$${d.ppm2} MXN/m²**)\n`;
      md += `- **Ventaja competitiva:** ${diffLabel} · **Opportunity Score: ${d.opportunity_score}/100**\n`;
      md += `- **Contacto:** ${d.phone || 'Ver publicación'} · [Abrir anuncio original](${d.link})\n\n`;
    });

    if (ventas.length > 0) {
      md += `## 4. Oportunidades Destacadas de Venta (Patrimonial / Inversión)\n\n`;
      ventas.slice(0, 4).forEach((v, idx) => {
        const ppm2Venta = v.area_m2 > 0 ? Math.round(v.price / v.area_m2) : 0;
        md += `${idx + 1}. **${v.title}** (${v.zone}) — **$${v.price.toLocaleString('es-MX')} MXN** (${v.area_m2} m² · $${ppm2Venta.toLocaleString('es-MX')}/m²) [${v.seller_type === 'directo' ? '🤝 Trato Directo' : '🏢 Inmobiliaria'}]\n`;
      });
    }

    fs.writeFileSync(reportPath, md, 'utf-8');

    const deliverable = registerOutboxFile({
      filename: reportFilename,
      title: `Informe de Inteligencia de Mercado (${today})`,
      agentId: 'analista-mercado',
      agentName: 'Analista de Mercado',
      type: 'markdown',
      summary: `${properties.length} propiedades auditadas en ${zoneStats.length} sub-zonas. Top deal: ${topDeals[0]?.title || 'N/A'}.`
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    updateAgentTelemetry('analista-mercado', {
      currentTask: 'En Espera (Standby)',
      lastRunAt: new Date().toLocaleTimeString(),
      lastDurationSec: elapsed,
      metrics: {
         auditadas: properties.length,
        zonas: zoneStats.length,
        tratoDirecto: directos.length,
        medianaM2: `$${globalMedianPpm2}`
      },
      lastDeliverable: reportFilename
    });

    addLog(
      'Analista de Mercado',
      `Informe generado en server/outbox/${reportFilename} (${elapsed}s). Listo para inspección.`
    );

    return {
      zoneStats,
      topDeals,
      ventas,
      deliverable
    };
  } catch (err) {
    addLog('Analista de Mercado', `Error durante el análisis: ${err.message}`);
    return null;
  } finally {
    updateAgentStatus('analista-mercado', 'idle');
  }
}
