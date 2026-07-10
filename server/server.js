import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { runCazaOportunidades } from './agents/cazaOportunidades.js';
import { runComunicacion } from './agents/comunicacion.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Estado en memoria de los agentes
const agents = {
  'caza-oportunidades': {
    id: 'caza-oportunidades',
    name: 'Caza oportunidades',
    role: 'Scraper & Localizador de Ofertas',
    status: 'idle', // idle, working, offline
    color: '#3b82f6',
    iconName: 'Search',
    version: '2.5.0'
  },
  'comunicacion': {
    id: 'comunicacion',
    name: 'Comunicación',
    role: 'Reportes y Notificaciones WhatsApp',
    status: 'idle', // idle, working, offline
    color: '#10b981',
    iconName: 'MessageSquare',
    version: '2.5.0'
  }
};

const logs = [
  { timestamp: new Date().toLocaleTimeString(), agent: 'Sistema', text: 'Backend de Agency OS inicializado correctamente.' }
];

export function addLog(agentName, text) {
  const logEntry = {
    timestamp: new Date().toLocaleTimeString(),
    agent: agentName,
    text
  };
  logs.push(logEntry);
  if (logs.length > 100) logs.shift(); // limitar a los últimos 100 logs
}

export function updateAgentStatus(agentId, status) {
  if (agents[agentId]) {
    agents[agentId].status = status;
  }
}

// Endpoints
app.get('/api/agents', (req, res) => {
  res.json(Object.values(agents));
});

app.get('/api/agents/logs', (req, res) => {
  res.json(logs);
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
  addLog('Sistema', `Activando agente: ${agents[id].name}...`);

  // Ejecución asíncrona
  if (id === 'caza-oportunidades') {
    runCazaOportunidades().catch(err => {
      addLog('Caza oportunidades', `Error crítico en ejecución: ${err.message}`);
      updateAgentStatus('caza-oportunidades', 'idle');
    });
  } else if (id === 'comunicacion') {
    runComunicacion().catch(err => {
      addLog('Comunicación', `Error crítico en ejecución: ${err.message}`);
      updateAgentStatus('comunicacion', 'idle');
    });
  }

  res.json({ success: true, message: `Agente ${agents[id].name} activado` });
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


app.listen(PORT, () => {
  console.log(`[Agency-OS Backend] Servidor corriendo en http://localhost:${PORT}`);
});
