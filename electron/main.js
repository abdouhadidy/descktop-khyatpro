const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');
const { spawn, execSync } = require('child_process');

let mainWindow = null;
let nextProcess = null;

function loadEnvFile(envPath) {
  const envVars = {};
  if (!envPath || !fs.existsSync(envPath)) return envVars;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    envVars[key] = val;
  }
  return envVars;
}

function resolveEnvVars() {
  const rootEnv = loadEnvFile(path.join(__dirname, '..', '.env.local'));
  const packagedEnv = loadEnvFile(path.join(process.resourcesPath || '', '.env.local'));
  return Object.assign({}, packagedEnv, rootEnv);
}

function findServerScript(baseDir) {
  const direct = path.join(baseDir, 'server.js');
  if (fs.existsSync(direct)) return { scriptPath: direct, cwd: baseDir };
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const nested = path.join(baseDir, entry.name, 'server.js');
      if (fs.existsSync(nested)) return { scriptPath: nested, cwd: path.join(baseDir, entry.name) };
    }
  }
  return null;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function waitForServer(url, timeoutMs = 35000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const ping = () => {
      http.get(url, (res) => {
        res.resume();
        resolve();
      }).on('error', () => {
        if (Date.now() - start > timeoutMs) reject(new Error('Timeout waiting for KhayatPro server'));
        else setTimeout(ping, 250);
      });
    };
    ping();
  });
}

function killNextProcess() {
  if (!nextProcess || !nextProcess.pid) return;
  try {
    if (process.platform === 'win32') execSync('taskkill /pid ' + nextProcess.pid + ' /T /F', { stdio: 'ignore' });
    else nextProcess.kill('SIGTERM');
  } catch (_) {}
  nextProcess = null;
}

function startNextServer(port) {
  const isDev = !app.isPackaged;
  const loadedEnv = resolveEnvVars();

  if (isDev) {
    const nextBin = path.join(__dirname, '..', 'node_modules', 'next', 'dist', 'bin', 'next');
    nextProcess = spawn(process.execPath, [nextBin, 'dev', '--webpack', '-p', String(port), '-H', '127.0.0.1'], {
      cwd: path.join(__dirname, '..'),
      env: Object.assign({}, process.env, loadedEnv, { ELECTRON_RUN_AS_NODE: '1', NODE_ENV: 'development' }),
      stdio: 'inherit',
    });
  } else {
    const standaloneRoot = path.join(process.resourcesPath, 'standalone');
    const found = findServerScript(standaloneRoot);
    if (!found) throw new Error('Could not find standalone server.js');
    nextProcess = spawn(process.execPath, [found.scriptPath], {
      cwd: found.cwd,
      env: Object.assign({}, process.env, loadedEnv, { ELECTRON_RUN_AS_NODE: '1', NODE_ENV: 'production', PORT: String(port), HOSTNAME: '127.0.0.1' }),
      stdio: 'inherit',
    });
  }
}

async function createWindow() {
  const port = await getFreePort();
  const appUrl = 'http://127.0.0.1:' + port;
  startNextServer(port);
  await waitForServer(appUrl);

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    title: 'KhayatPro',
    backgroundColor: '#090D0B',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  await mainWindow.loadURL(appUrl);
  mainWindow.setTitle('KhayatPro');
  mainWindow.on('page-title-updated', (e) => {
    e.preventDefault();
    mainWindow.setTitle('KhayatPro');
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('app:print-ticket', async () => {
  if (!mainWindow) return false;
  mainWindow.webContents.print({ silent: false, printBackground: true });
  return true;
});

app.whenReady().then(createWindow);
app.on('before-quit', killNextProcess);
app.on('window-all-closed', () => {
  killNextProcess();
  if (process.platform !== 'darwin') app.quit();
});