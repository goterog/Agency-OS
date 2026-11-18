import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BROWSER_PROFILE_DIR = path.join(__dirname, '../.browser-profile');

// Registro en memoria de contextos activos indexados por profileSubdir
const activeContexts = new Map();

/**
 * Cierra contextos previos registrados y termina procesos huérfanos de Chrome/Edge
 * que mantengan bloqueado el directorio del perfil en Windows.
 */
export async function cleanupOrphanedProfileProcesses(profileSubdir, userDataDir) {
  const prevContext = activeContexts.get(profileSubdir);
  if (prevContext) {
    activeContexts.delete(profileSubdir);
    await prevContext.close().catch(() => {});
  }

  const safeSubdir = String(profileSubdir || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (process.platform === 'win32' && safeSubdir) {
    try {
      const psCmd = `Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'chrome.exe' -or $_.Name -eq 'msedge.exe') -and $_.CommandLine -like '*${safeSubdir}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`;
      await execAsync(`powershell -NoProfile -Command "${psCmd}"`, { timeout: 6000 });
      await new Promise(resolve => setTimeout(resolve, 350));
    } catch {
      // Ignorar si no existen procesos o PowerShell devuelve vacío
    }
  }

  if (userDataDir && fs.existsSync(userDataDir)) {
    for (const lockName of ['SingletonLock', 'SingletonCookie', 'SingletonSocket', 'lockfile']) {
      const lockPath = path.join(userDataDir, lockName);
      if (fs.existsSync(lockPath)) {
        try {
          fs.unlinkSync(lockPath);
        } catch {
          // El SO podría haberlo liberado justo antes
        }
      }
    }
  }
}

export function getActiveContext(profileSubdir) {
  return activeContexts.get(profileSubdir) || null;
}

/**
 * Lanza un contexto persistente de Chrome o Edge con parches de sigilo (Stealth)
 * y geolocalización configurada en Santiago, Nuevo León.
 */
export async function launchStealthContext({ headless = true, profileSubdir = 'default' } = {}) {
  const userDataDir = path.join(BROWSER_PROFILE_DIR, profileSubdir);
  if (!fs.existsSync(userDataDir)) {
    fs.mkdirSync(userDataDir, { recursive: true });
  }

  await cleanupOrphanedProfileProcesses(profileSubdir, userDataDir);

  const args = [
    '--disable-blink-features=AutomationControlled',
    '--disable-features=IsolateOrigins,site-per-process',
    '--no-default-browser-check',
    '--no-first-run'
  ];

  if (!headless) {
    args.push('--start-maximized');
  }

  const launchOptions = {
    headless,
    locale: 'es-MX',
    timezoneId: 'America/Monterrey',
    geolocation: { latitude: 25.4242, longitude: -100.1522 },
    permissions: ['geolocation'],
    viewport: headless ? { width: 1366, height: 840 } : null,
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    args
  };

  let context;
  let chromeError;

  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      ...launchOptions,
      channel: 'chrome'
    });
  } catch (err) {
    chromeError = err;
    try {
      context = await chromium.launchPersistentContext(userDataDir, {
        ...launchOptions,
        channel: 'msedge'
      });
    } catch (edgeErr) {
      throw new Error(
        `No se pudo iniciar Chrome ni Edge (${chromeError.message} | Edge: ${edgeErr.message})`
      );
    }
  }

  activeContexts.set(profileSubdir, context);
  context.on('close', () => {
    if (activeContexts.get(profileSubdir) === context) {
      activeContexts.delete(profileSubdir);
    }
  });

  // Inyectar script de sigilo para ocultar huellas de automatización CDP/Webdriver
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    Object.defineProperty(navigator, 'languages', { get: () => ['es-MX', 'es', 'en-US', 'en'] });
    Object.defineProperty(navigator, 'platform', { get: () => 'Win32' });
    if (!window.chrome) {
      window.chrome = { runtime: {} };
    }
  });

  return context;
}
