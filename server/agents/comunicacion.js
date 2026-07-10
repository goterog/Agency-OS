import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { addLog, updateAgentStatus } from '../server.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runComunicacion() {
  addLog('Comunicación', 'Iniciando generación de reporte y envío a WhatsApp...');
  
  const phone = process.env.WHATSAPP_PHONE;
  const apikey = process.env.CALLMEBOT_API_KEY;
  
  // Validar si las credenciales son de marcador de posición
  if (!phone || !apikey || phone.includes('XXXXXXXXXX') || apikey.includes('XXXXXX')) {
    addLog('Comunicación', 'Advertencia: Variables de WhatsApp no configuradas en server/.env.');
    addLog('Comunicación', 'Mensaje no enviado. Favor de editar server/.env con tu número y API Key reales.');
    updateAgentStatus('comunicacion', 'idle');
    addLog('Comunicación', 'Agente finalizado. Pasando a modo Standby.');
    return;
  }
  
  const propertiesPath = path.join(__dirname, '../../src/data/properties.json');
  
  if (!fs.existsSync(propertiesPath)) {
    addLog('Comunicación', 'Error: No se encontró el dataset de propiedades. Ejecuta Caza Oportunidades primero.');
    updateAgentStatus('comunicacion', 'idle');
    return;
  }
  
  try {
    const rawData = fs.readFileSync(propertiesPath, 'utf-8');
    const properties = JSON.parse(rawData);
    
    if (properties.length === 0) {
      addLog('Comunicación', 'El dataset está vacío. No hay propiedades destacadas para reportar.');
      updateAgentStatus('comunicacion', 'idle');
      return;
    }
    
    // Tomar las top 3 más económicas (ya vienen ordenadas)
    const featured = properties.slice(0, 3);
    const today = new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
    
    let report = `*AGENCY OS: REPORTE INMOBILIARIO* 🏢\n`;
    report += `*Zona:* Santiago, Nuevo León\n`;
    report += `*Fecha:* ${today}\n\n`;
    report += `Hola Director. Aquí tienes las propiedades destacadas más económicas encontradas hoy:\n\n`;
    
    featured.forEach((p, index) => {
      report += `${index + 1}. *${p.title}*\n`;
      report += `💰 *Precio:* $${p.price.toLocaleString('es-MX')} MXN/mes\n`;
      report += `📐 *Superficie:* ${p.area_m2} m²\n`;
      report += `🛏️ ${p.bedrooms} Rec. | 🚽 ${p.bathrooms} Baños\n`;
      if (p.link) {
        report += `🔗 *Ver publicación:* ${p.link}\n`;
      }
      report += `\n`;
    });
    
    report += `_Mensaje automático enviado desde Agency OS Control Panel._ 🤖`;
    
    addLog('Comunicación', `Reporte compilado. Enviando a ${phone}...`);
    
    // Llamar a la API de CallMeBot
    const response = await axios.get('https://api.callmebot.com/whatsapp.php', {
      params: {
        phone,
        text: report,
        apikey
      },
      timeout: 15000
    });
    
    if (response.status === 200 || response.data.includes('Message queued') || response.data.includes('Message sent')) {
      addLog('Comunicación', '¡Reporte enviado exitosamente a WhatsApp!');
    } else {
      addLog('Comunicación', `Respuesta inesperada de CallMeBot: ${response.data}`);
    }
    
  } catch (error) {
    addLog('Comunicación', `Error al enviar WhatsApp: ${error.message}`);
  } finally {
    updateAgentStatus('comunicacion', 'idle');
    addLog('Comunicación', 'Agente finalizado. Pasando a modo Standby.');
  }
}
