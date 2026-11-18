import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { addLog, updateAgentStatus, updateAgentTelemetry, registerOutboxFile } from '../server.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Agente 4: Comunicación & Despacho WhatsApp
 * Genera siempre un boletín ejecutivo listo para enviar por WhatsApp/Telegram en server/outbox/
 * (con enlaces wa.me directos para contactar propietarios) y, si hay credenciales CallMeBot en .env,
 * envía el mensaje automáticamente al celular del director.
 */
export async function runComunicacion() {
  const startTime = Date.now();
  updateAgentStatus('comunicacion', 'working');
  updateAgentTelemetry('comunicacion', {
    currentTask: 'Compilando boletín de oportunidades para WhatsApp...'
  });
  addLog('Comunicación', 'Iniciando compilación de boletín ejecutivo y despacho WhatsApp...');

  const propertiesPath = path.join(__dirname, '../../src/data/properties.json');
  if (!fs.existsSync(propertiesPath)) {
    addLog('Comunicación', 'Error: No se encontró el dataset de propiedades. Ejecuta Caza Oportunidades primero.');
    updateAgentStatus('comunicacion', 'idle');
    return null;
  }

  try {
    const properties = JSON.parse(fs.readFileSync(propertiesPath, 'utf-8'));
    if (!Array.isArray(properties) || properties.length === 0) {
      addLog('Comunicación', 'El dataset está vacío. No hay propiedades destacadas para reportar.');
      updateAgentStatus('comunicacion', 'idle');
      return null;
    }

    // Priorizar las top 3 de mayor Opportunity Score en Renta y la #1 de Venta
    const topRentas = properties
      .filter(p => (p.operation || 'Renta') === 'Renta')
      .sort((a, b) => b.opportunity_score - a.opportunity_score)
      .slice(0, 3);

    const topVenta = properties
      .filter(p => p.operation === 'Venta')
      .sort((a, b) => b.opportunity_score - a.opportunity_score)[0];

    const directTotal = properties.filter(p => p.seller_type === 'directo').length;
    const todayIso = new Date().toISOString().split('T')[0];
    const todayFormatted = new Date().toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    let report = `*AGENCY OS: REPORTE INMOBILIARIO* 🏢\n`;
    report += `*Zona:* Santiago, Nuevo León\n`;
    report += `*Fecha:* ${todayFormatted}\n`;
    report += `*Inventario Activo:* ${properties.length} inmuebles (${directTotal} de Trato Directo 🤝)\n\n`;
    report += `🔥 *TOP OPORTUNIDADES EN RENTA:*\n\n`;

    topRentas.forEach((p, index) => {
      const tratoTag = p.seller_type === 'directo' ? '🤝 Trato Directo' : '🏢 Inmobiliaria';
      report += `${index + 1}. *${p.title}* (${p.zone})\n`;
      report += `💰 *Renta:* $${p.price.toLocaleString('es-MX')} MXN/mes | ⭐ Score: ${p.opportunity_score}\n`;
      report += `📐 ${p.area_m2} m² | 🏷️ ${p.type} | ${tratoTag} (${p.source})\n`;
      if (p.phone && p.phone !== 'Sin teléfono') {
        report += `📞 *Tel:* ${p.phone}\n`;
      }
      if (p.link) {
        report += `🔗 ${p.link}\n`;
      }
      report += `\n`;
    });

    if (topVenta) {
      report += `🔑 *OPORTUNIDAD DESTACADA EN VENTA:*\n`;
      report += `• *${topVenta.title}* (${topVenta.zone})\n`;
      report += `💰 *Precio:* $${topVenta.price.toLocaleString('es-MX')} MXN (${topVenta.area_m2} m²) | ${topVenta.seller_type === 'directo' ? '🤝 Trato Directo' : '🏢 Inmobiliaria'}\n`;
      if (topVenta.link) report += `🔗 ${topVenta.link}\n\n`;
    }

    report += `_Generado automáticamente por Agency OS Control Plane._ 🤖`;

    // Guardar siempre en server/outbox/ para que el usuario pueda verlo, copiarlo o enviarlo con 1 clic desde la UI
    const outboxDir = path.join(__dirname, '../outbox');
    if (!fs.existsSync(outboxDir)) {
      fs.mkdirSync(outboxDir, { recursive: true });
    }
    const filename = `reporte_whatsapp_${todayIso}.txt`;
    fs.writeFileSync(path.join(outboxDir, filename), report, 'utf-8');

    const deliverable = registerOutboxFile({
      filename,
      title: `Boletín Ejecutivo WhatsApp (${todayIso})`,
      agentId: 'comunicacion',
      agentName: 'Comunicación',
      type: 'whatsapp',
      summary: `Resumen listo para envío con Top ${topRentas.length} rentas y ${topVenta ? '1 venta' : '0 ventas'} destacadas.`
    });

    addLog('Comunicación', `Boletín WhatsApp guardado en server/outbox/${filename}.`);

    // Envío opcional por CallMeBot si las credenciales están configuradas en server/.env
    const phone = process.env.WHATSAPP_PHONE;
    const apikey = process.env.CALLMEBOT_API_KEY;
    let sentViaApi = false;

    if (!phone || !apikey || phone.includes('XXXXXXXXXX') || apikey.includes('XXXXXX')) {
      addLog(
        'Comunicación',
        'Modo Local Activo: Puedes copiar el mensaje o abrirlo en WhatsApp Web directamente desde la Bandeja de Entregables (configura server/.env si deseas envío automático vía CallMeBot).'
      );
    } else {
      updateAgentTelemetry('comunicacion', {
        currentTask: `Enviando vía CallMeBot a ${phone}...`
      });
      addLog('Comunicación', `Enviando reporte por API CallMeBot al número ${phone}...`);
      const response = await axios.get('https://api.callmebot.com/whatsapp.php', {
        params: { phone, text: report, apikey },
        timeout: 15000
      });

      if (
        response.status === 200 ||
        String(response.data).includes('Message queued') ||
        String(response.data).includes('Message sent')
      ) {
        sentViaApi = true;
        addLog('Comunicación', '¡Reporte enviado exitosamente a tu WhatsApp vía CallMeBot!');
      } else {
        addLog('Comunicación', `Respuesta de CallMeBot: ${response.data}`);
      }
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    updateAgentTelemetry('comunicacion', {
      currentTask: 'En Espera (Standby)',
      lastRunAt: new Date().toLocaleTimeString(),
      lastDurationSec: elapsed,
      metrics: {
        destacadas: topRentas.length + (topVenta ? 1 : 0),
        tratoDirecto: directTotal,
        canal: sentViaApi ? 'CallMeBot + Outbox' : 'Outbox / WA Web'
      },
      lastDeliverable: filename
    });

    return { report, deliverable, sentViaApi };
  } catch (error) {
    addLog('Comunicación', `Error en agente Comunicación: ${error.message}`);
    return null;
  } finally {
    updateAgentStatus('comunicacion', 'idle');
    addLog('Comunicación', 'Agente finalizado. Pasando a modo Standby.');
  }
}
