import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { addLog, updateAgentStatus, updateAgentTelemetry, registerOutboxFile } from '../server.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Agente 3: Legal & Fichas Técnicas (legal-drafter)
 * Toma las mejores oportunidades (priorizando Trato Directo) y genera:
 * 1. Fichas de Negociación con precio objetivo sugerido (-8% a -10%) y guion de contacto.
 * 2. Borrador de Carta de Intención / Contrato de Arrendamiento o Promesa de Compraventa (Nuevo León).
 */
export async function runLegalDrafter() {
  const startTime = Date.now();
  updateAgentStatus('legal-drafter', 'working');
  updateAgentTelemetry('legal-drafter', {
    currentTask: 'Seleccionando oportunidades de Trato Directo para instrumentación...'
  });
  addLog('Legal & Fichas', 'Iniciando generación de fichas de negociación y borradores legales...');

  const propertiesPath = path.join(__dirname, '../../src/data/properties.json');
  if (!fs.existsSync(propertiesPath)) {
    addLog('Legal & Fichas', 'Error: No se encontró src/data/properties.json.');
    updateAgentStatus('legal-drafter', 'idle');
    return null;
  }

  try {
    const properties = JSON.parse(fs.readFileSync(propertiesPath, 'utf-8'));
    if (!Array.isArray(properties) || properties.length === 0) {
      addLog('Legal & Fichas', 'Sin propiedades disponibles para redactar documentos.');
      updateAgentStatus('legal-drafter', 'idle');
      return null;
    }

    // Priorizar las top 3 de Trato Directo en Renta y la #1 de Venta
    const topDirectRentals = properties
      .filter(p => (p.operation || 'Renta') === 'Renta' && p.seller_type === 'directo')
      .sort((a, b) => b.opportunity_score - a.opportunity_score)
      .slice(0, 3);

    const topSale = properties
      .filter(p => p.operation === 'Venta')
      .sort((a, b) => b.opportunity_score - a.opportunity_score)[0];

    const selected = [...topDirectRentals];
    if (topSale) selected.push(topSale);

    addLog(
      'Legal & Fichas',
      `Seleccionadas ${selected.length} propiedades clave (${topDirectRentals.length} Rentas Directas + ${topSale ? '1 Venta' : '0 Ventas'}) para expediente.`
    );

    updateAgentTelemetry('legal-drafter', {
      currentTask: 'Redactando cláusulas y estrategia de negociación (Nuevo León)...'
    });

    const today = new Date().toISOString().split('T')[0];
    const fechaLarga = new Date().toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const outboxDir = path.join(__dirname, '../outbox');
    if (!fs.existsSync(outboxDir)) {
      fs.mkdirSync(outboxDir, { recursive: true });
    }

    const filename = `fichas_y_contratos_${today}.md`;
    const filePath = path.join(outboxDir, filename);

    let doc = `# 📄 Expediente de Fichas de Oferta y Borradores Legales\n`;
    doc += `**Municipio:** Santiago, Nuevo León · **Fecha:** ${fechaLarga}  \n`;
    doc += `**Generado por:** Agente Legal & Fichas v3.0  \n\n`;
    doc += `---\n\n`;
    doc += `## Parte 1: Fichas de Negociación y Contacto Directo\n\n`;

    selected.forEach((p, idx) => {
      const isSale = p.operation === 'Venta';
      const targetDiscount = p.seller_type === 'directo' ? 0.92 : 0.95; // 8% dto en trato directo, 5% en agencia
      const targetPrice = Math.round((p.price * targetDiscount) / 100) * 100;
      const ppm2 = p.area_m2 > 0 ? Math.round(p.price / p.area_m2) : 0;

      doc += `### Ficha #${idx + 1}: ${p.title}\n`;
      doc += `- **ID Interno:** \`${p.id}\` | **Categoría:** ${p.type} | **Operación:** ${p.operation || 'Renta'}\n`;
      doc += `- **Ubicación:** ${p.zone}\n`;
      doc += `- **Modalidad de Vendedor:** ${p.seller_type === 'directo' ? '🤝 Trato Directo (Propietario)' : '🏢 Inmobiliaria'} (${p.source})\n`;
      doc += `- **Precio Publicado:** $${p.price.toLocaleString('es-MX')} MXN ${isSale ? '' : '/ mes'} (${p.area_m2} m² → $${ppm2.toLocaleString('es-MX')}/m²)\n`;
      doc += `- **🎯 Oferta Inicial Sugerida (-${Math.round((1 - targetDiscount) * 100)}%):** **$${targetPrice.toLocaleString('es-MX')} MXN ${isSale ? '' : '/ mes'}**\n`;
      doc += `- **Teléfono / Contacto:** ${p.phone || 'Contactar vía enlace'} · [Ver publicación](${p.link})\n`;
      doc += `- **Guion de Primer Contacto (WhatsApp):**\n`;
      doc += `  > *"Hola, buen día. Vi su publicación de ${p.title} en ${p.zone} ($${p.price.toLocaleString('es-MX')}). Represento a clientes verificados buscando en Santiago y nos interesa agendar una visita esta semana. ¿Sigue disponible y es trato directo?"*\n\n`;

      addLog(
        'Legal & Fichas',
        `Ficha #${idx + 1} generada: "${p.title}" → Precio objetivo sugerido: $${targetPrice.toLocaleString('es-MX')} MXN.`
      );
    });

    // Parte 2: Borrador de Contrato de Arrendamiento / Carta de Intención para la propiedad #1
    const leadProp = selected[0] || properties[0];
    const leadTargetPrice = Math.round((leadProp.price * 0.92) / 100) * 100;

    doc += `---\n\n`;
    doc += `## Parte 2: Borrador de Carta de Intención y Contrato Base (Nuevo León)\n\n`;
    doc += `> **Inmueble pre-cargado:** ${leadProp.title} (${leadProp.zone})  \n`;
    doc += `> **Referencia:** \`${leadProp.id}\` · **Superficie aprox.:** ${leadProp.area_m2} m²\n\n`;
    doc += `### CARTA DE INTENCIÓN Y OFERTA FORMAL DE ${leadProp.operation === 'Venta' ? 'COMPRAVENTA' : 'ARRENDAMIENTO'}\n\n`;
    doc += `En el municipio de **Santiago, Nuevo León**, a **${fechaLarga}**.\n\n`;
    doc += `**1. OBJETO:** Por medio de la presente, el Interesado manifiesta su intención formal de celebrar un contrato de **${leadProp.operation === 'Venta' ? 'Compraventa' : 'Arrendamiento'}** respecto al inmueble tipo **${leadProp.type}** identificado como *"${leadProp.title}"*, ubicado en **${leadProp.zone}**, con superficie aproximada de **${leadProp.area_m2} m²**.\n\n`;
    doc += `**2. CONTRAPRESTACIÓN PROPUESTA:**\n`;
    doc += `- **Monto ofertado:** **$${leadTargetPrice.toLocaleString('es-MX')} MXN** (Precio de lista original: $${leadProp.price.toLocaleString('es-MX')} MXN).\n`;
    if ((leadProp.operation || 'Renta') === 'Renta') {
      doc += `- **Vigencia propuesta:** 12 (doce) meses forzosos para ambas partes.\n`;
      doc += `- **Garantía:** 1 (un) mes de depósito en garantía equivalente a $${leadTargetPrice.toLocaleString('es-MX')} MXN.\n`;
    } else {
      doc += `- **Forma de pago:** Recursos propios / Crédito bancario a la firma de escritura pública ante Notario Público de Nuevo León.\n`;
    }
    doc += `\n**3. DEBIDA DILIGENCIA (CHECKLIST JURÍDICO SANTIAGO, N.L.):**\n`;
    doc += `- [ ] Verificación de titularidad en el Instituto Registral y Catastral del Estado de Nuevo León (IRCNL).\n`;
    doc += `- [ ] Comprobante de no adeudo de Impuesto Predial en el Municipio de Santiago, N.L.\n`;
    doc += `- [ ] Verificación de servicios activos (Agua y Drenaje de Monterrey / CFE / factibilidad en caso de quinta o lote campestre).\n`;
    doc += `- [ ] Identificación oficial vigente del propietario (${leadProp.seller_type === 'directo' ? 'Trato Directo confirmado' : 'Solicitar poder o contrato de corretaje a la agencia'}).\n\n`;
    doc += `**4. VIGENCIA DE LA OFERTA:** La presente propuesta tiene una validez de **5 días naturales** a partir de su entrega.\n`;

    fs.writeFileSync(filePath, doc, 'utf-8');

    const deliverable = registerOutboxFile({
      filename,
      title: `Expediente de Fichas y Contratos (${today})`,
      agentId: 'legal-drafter',
      agentName: 'Legal & Fichas',
      type: 'markdown',
      summary: `${selected.length} fichas de negociación con precios objetivo + Carta de Intención legal para "${leadProp.title}".`
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    updateAgentTelemetry('legal-drafter', {
      currentTask: 'En Espera (Standby)',
      lastRunAt: new Date().toLocaleTimeString(),
      lastDurationSec: elapsed,
      metrics: {
        fichas: selected.length,
        contratos: 1,
        ahorroSugerido: '8%'
      },
      lastDeliverable: filename
    });

    addLog('Legal & Fichas', `Expediente guardado en server/outbox/${filename} (${elapsed}s).`);
    return { selected, deliverable };
  } catch (err) {
    addLog('Legal & Fichas', `Error generando documentos: ${err.message}`);
    return null;
  } finally {
    updateAgentStatus('legal-drafter', 'idle');
  }
}
