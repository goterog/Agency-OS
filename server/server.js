import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { runCazaOportunidades } from './agents/cazaOportunidades.js';
import { runAnalistaMercado } from './agents/analistaMercado.js';
import { runLegalDrafter } from './agents/legalDrafter.js';
import { runComunicacion } from './agents/comunicacion.js';
import {
  openFacebookLoginSession,
  closeFacebookLoginSession,
  saveFacebookCookies,
  checkFacebookSessionStatus
} from './agents/fbMarketplace.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Estado en memoria de los 4 agentes colaborativos
const agents = {
  'caza-oportunidades': {
    id: 'caza-oportunidades',
    name: 'Caza oportunidades',
    role: 'Scraper Multicapa & Trato Directo (FB + ML + Lamudi)',
    status: 'idle',
    color: '#3b82f6',
    iconName: 'Search',
    version: '3.0.0',
    currentTask: 'En Espera (Standby)',
    lastRunAt: null,
    lastDurationSec: null,
    metrics: { propiedades: 92, tratoDirecto: 68, fuentes: 3 },
    lastDeliverable: null,
    recentLogs: []
  },
  'analista-mercado': {
    id: 'analista-mercado',
    name: 'Analista de Mercado',
    role: 'Valuación Zonal ($/m²) & Detector de Gangas',
    status: 'idle',
    color: '#fbbf24',
    iconName: 'BarChart3',
    version: '3.0.0',
    currentTask: 'En Espera (Standby)',
    lastRunAt: null,
    lastDurationSec: null,
    metrics: {},
    lastDeliverable: null,
    recentLogs: []
  },
  'legal-drafter': {
    id: 'legal-drafter',
    name: 'Legal & Fichas',
    role: 'Fichas de Negociación & Contratos (N.L.)',
    status: 'idle',
    color: '#a855f7',
    iconName: 'FileText',
    version: '3.0.0',
    currentTask: 'En Espera (Standby)',
    lastRunAt: null,
    lastDurationSec: null,
    metrics: {},
    lastDeliverable: null,
    recentLogs: []
  },
  'comunicacion': {
    id: 'comunicacion',
    name: 'Comunicación',
    role: 'Boletín Ejecutivo & Despacho WhatsApp',
    status: 'idle',
    color: '#10b981',
    iconName: 'MessageSquare',
    version: '3.0.0',
    currentTask: 'En Espera (Standby)',
    lastRunAt: null,
    lastDurationSec: null,
    metrics: {},
    lastDeliverable: null,
    recentLogs: []
  }
};

const nameToAgentId = {
  'Caza oportunidades': 'caza-oportunidades',
  'Analista de Mercado': 'analista-mercado',
  'Legal & Fichas': 'legal-drafter',
  'Comunicación': 'comunicacion'
};

let pipelineRunning = false;

const logs = [
  {
    id: 1,
    timestamp: new Date().toLocaleTimeString(),
    agent: 'Sistema',
    text: 'Centro de Control Multi-Agente v3.0 inicializado (4 agentes activos).'
  }
];
let nextLogId = 2;

const outboxRegistry = [];

export function addLog(agentName, text) {
  const logEntry = {
    id: nextLogId++,
    timestamp: new Date().toLocaleTimeString(),
    agent: agentName,
    text
  };
  logs.push(logEntry);
  if (logs.length > 250) logs.shift();

  const agentId = nameToAgentId[agentName];
  if (agentId && agents[agentId]) {
    agents[agentId].recentLogs = [...(agents[agentId].recentLogs || []).slice(-4), logEntry];
  }
}

export function updateAgentStatus(agentId, status) {
  if (agents[agentId]) {
    agents[agentId].status = status;
  }
}

export function updateAgentTelemetry(agentId, patch = {}) {
  if (agents[agentId]) {
    Object.assign(agents[agentId], patch);
  }
}

export function registerOutboxFile(item) {
  const entry = {
    ...item,
    createdAt: new Date().toLocaleTimeString()
  };
  const existingIdx = outboxRegistry.findIndex(x => x.filename === item.filename);
  if (existingIdx >= 0) {
    outboxRegistry[existingIdx] = entry;
  } else {
    outboxRegistry.unshift(entry);
  }
  return entry;
}

// Cargar entregables existentes en server/outbox al iniciar
function loadExistingOutbox() {
  const outboxDir = path.join(__dirname, 'outbox');
  if (!fs.existsSync(outboxDir)) return;
  try {
    const files = fs.readdirSync(outboxDir).filter(f => f.endsWith('.md') || f.endsWith('.txt'));
    for (const filename of files) {
      let agentId = 'analista-mercado';
      let agentName = 'Analista de Mercado';
      let title = filename;
      if (filename.startsWith('fichas_y_contratos_')) {
        agentId = 'legal-drafter';
        agentName = 'Legal & Fichas';
        title = `Expediente de Fichas y Contratos (${filename.replace('fichas_y_contratos_', '').replace('.md', '')})`;
      } else if (filename.startsWith('reporte_whatsapp_')) {
        agentId = 'comunicacion';
        agentName = 'Comunicación';
        title = `Boletín Ejecutivo WhatsApp (${filename.replace('reporte_whatsapp_', '').replace('.txt', '')})`;
      } else if (filename.startsWith('analisis_mercado_')) {
        title = `Informe de Inteligencia de Mercado (${filename.replace('analisis_mercado_', '').replace('.md', '')})`;
      }
      registerOutboxFile({
        filename,
        title,
        agentId,
        agentName,
        type: filename.endsWith('.txt') ? 'whatsapp' : 'markdown',
        summary: 'Entregable disponible en disco local (server/outbox/).'
      });
    }
  } catch {}
}
loadExistingOutbox();

async function triggerSingleAgent(id) {
  if (id === 'caza-oportunidades') return await runCazaOportunidades();
  if (id === 'analista-mercado') return await runAnalistaMercado();
  if (id === 'legal-drafter') return await runLegalDrafter();
  if (id === 'comunicacion') return await runComunicacion();
  return null;
}

// Orquestador Colaborativo (Cadena completa de los 4 agentes)
async function runCollaborativePipeline({ skipScraper = false } = {}) {
  if (pipelineRunning) return;
  pipelineRunning = true;
  addLog('Orquestador', '🚀 Iniciando Pipeline Multi-Agente Colaborativo para Santiago, N.L...');

  try {
    if (!skipScraper) {
      addLog('Orquestador', '[Paso 1/4] Delegando recolección multicapa a Caza oportunidades...');
      const props = await runCazaOportunidades();
      addLog(
        'Orquestador',
        `[HANDOFF] Caza oportunidades ➔ Analista de Mercado: ${props?.length || 0} propiedades entregadas.`
      );
    } else {
      addLog('Orquestador', '[Paso 1/4] Usando inventario activo en disco (modo rápido)...');
    }

    addLog('Orquestador', '[Paso 2/4] Delegando valuación zonal y detección de gangas a Analista de Mercado...');
    const analysis = await runAnalistaMercado();
    addLog(
      'Orquestador',
      `[HANDOFF] Analista de Mercado ➔ Legal & Fichas: ${analysis?.topDeals?.length || 0} oportunidades subvaluadas priorizadas.`
    );

    addLog('Orquestador', '[Paso 3/4] Delegando instrumentación de ofertas y contratos a Legal & Fichas...');
    const legal = await runLegalDrafter();
    addLog(
      'Orquestador',
      `[HANDOFF] Legal & Fichas ➔ Comunicación: ${legal?.selected?.length || 0} fichas y borradores listos.`
    );

    addLog('Orquestador', '[Paso 4/4] Delegando compilación de boletín WhatsApp a Comunicación...');
    await runComunicacion();

    addLog('Orquestador', '✅ Pipeline Colaborativo finalizado con éxito. Revisa la Bandeja de Entregables (Outbox).');
  } catch (err) {
    addLog('Orquestador', `❌ Error en Pipeline Colaborativo: ${err.message}`);
  } finally {
    pipelineRunning = false;
  }
}

// Endpoints de Agentes
app.get('/api/agents', (req, res) => {
  res.json({
    pipelineRunning,
    fbStatus: checkFacebookSessionStatus(),
    agents: Object.values(agents)
  });
});

app.get('/api/agents/logs', (req, res) => {
  res.json(logs);
});

app.post('/api/agents/logs/clear', (req, res) => {
  logs.length = 0;
  addLog('Sistema', 'Consola de logs limpiada manualmente.');
  res.json({ success: true });
});

app.post('/api/agents/:id/activate', async (req, res) => {
  const { id } = req.params;
  if (!agents[id]) {
    return res.status(404).json({ success: false, error: 'Agente no encontrado' });
  }

  if (agents[id].status === 'working') {
    return res.status(400).json({ success: false, error: 'El agente ya está trabajando' });
  }

  updateAgentStatus(id, 'working');
  addLog('Sistema', `Activando agente individual: ${agents[id].name}...`);

  triggerSingleAgent(id).catch(err => {
    addLog(agents[id].name, `Error crítico en ejecución: ${err.message}`);
    updateAgentStatus(id, 'idle');
  });

  res.json({ success: true, message: `Agente ${agents[id].name} activado` });
});

// Endpoint para lanzar el Pipeline Colaborativo Completo
app.post('/api/agents/pipeline', (req, res) => {
  if (pipelineRunning) {
    return res.status(400).json({ success: false, error: 'El pipeline colaborativo ya está en ejecución.' });
  }
  const { skipScraper = false } = req.body || {};
  runCollaborativePipeline({ skipScraper });
  res.json({
    success: true,
    message: 'Pipeline Multi-Agente iniciado.'
  });
});

// Endpoint para abrir ventana de inicio de sesión persistente de Facebook Marketplace
app.post('/api/agents/fb-setup', async (req, res) => {
  try {
    addLog('Sistema', 'Abriendo navegador con perfil persistente para autenticar Facebook Marketplace...');
    openFacebookLoginSession({ addLog }).catch(err => {
      addLog('Sistema', `Error al abrir ventana de Facebook: ${err.message}`);
    });
    res.json({
      success: true,
      message: 'Ventana de navegador abierta. Inicia sesión en Facebook y ciérrala al terminar.'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Endpoint para vincular sesión de Facebook directamente mediante cookies exportadas (p. ej. desde Firefox)
app.post('/api/agents/fb-cookies', (req, res) => {
  try {
    const { c_user, xs, datr, rawInput, rawJson } = req.body || {};
    saveFacebookCookies({ c_user, xs, datr, rawInput, rawJson, addLog });
    res.json({
      success: true,
      fbStatus: checkFacebookSessionStatus(),
      message: 'Sesión de Facebook Marketplace vinculada correctamente.'
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Endpoint para cerrar manualmente la ventana de login de Facebook y liberar el perfil
app.post('/api/agents/fb-close', async (req, res) => {
  try {
    const fbStatus = await closeFacebookLoginSession({ addLog });
    res.json({
      success: true,
      fbStatus,
      message: 'Ventana de login de Facebook Marketplace cerrada.'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Endpoints de Bandeja de Entregables (Outbox)
app.get('/api/outbox', (req, res) => {
  res.json(outboxRegistry);
});

app.get('/api/outbox/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const filePath = path.join(__dirname, 'outbox', safeName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Entregable no encontrado' });
  }
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    res.json({ filename: safeName, content });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint para obtener el inventario actual de propiedades en vivo
app.get('/api/properties/current', (req, res) => {
  const filePath = path.join(__dirname, '../src/data/properties.json');
  if (!fs.existsSync(filePath)) {
    return res.json([]);
  }
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    res.json(JSON.parse(data));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint para listar archivos históricos
app.get('/api/properties/history', (req, res) => {
  const archiveDir = path.join(__dirname, '../src/data/archive');
  if (!fs.existsSync(archiveDir)) {
    return res.json([]);
  }
  try {
    const files = fs.readdirSync(archiveDir)
      .filter(f => f.startsWith('properties_') && f.endsWith('.json'))
      .map(f => f.replace('properties_', '').replace('.json', ''));
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint para obtener los datos de una fecha histórica
app.get('/api/properties/history/:date', (req, res) => {
  const { date } = req.params;
  const filePath = path.join(__dirname, `../src/data/archive/properties_${date}.json`);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Archivo histórico no encontrado para esta fecha' });
  }
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    res.json(JSON.parse(data));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  app.listen(PORT, () => {
    console.log(`[Agency-OS Backend] Servidor corriendo en http://localhost:${PORT}`);
  });
}
