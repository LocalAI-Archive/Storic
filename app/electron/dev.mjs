import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(__dirname, '..');

function parsePort(raw, fallback) {
  const val = raw ? String(raw).trim() : String(fallback);
  if (!/^[1-9][0-9]{0,4}$/.test(val)) {
    throw new Error(`Invalid FRONTEND_PORT: ${val}`);
  }
  const num = Number.parseInt(val, 10);
  if (num < 1 || num > 65535) {
    throw new Error(`FRONTEND_PORT out of range: ${num}`);
  }
  return num;
}

const FRONTEND_PORT = parsePort(process.env.FRONTEND_PORT, 5173);
const FRONTEND_URL = `http://127.0.0.1:${FRONTEND_PORT}/`;
const attachIfRunning = process.argv.includes('--attach-if-running');

function isPortListening(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      resolve(false);
    });
  });
}

async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { redirect: 'error' });
      if (res.ok) return;
    } catch {
      // Server still booting.
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for Vite server at ${url}`);
}

const alreadyRunning = await isPortListening(FRONTEND_PORT);
if (alreadyRunning && !attachIfRunning) {
  console.error(
    `Port 127.0.0.1:${FRONTEND_PORT} is already in use. Stop the existing Vite process before launching Storic desktop.`
  );
  process.exit(1);
}

const electronExe = require('electron');
if (!electronExe || !fs.existsSync(electronExe)) {
  console.error(
    'Electron binary is not installed yet. Run "node node_modules/electron/install.js" (or npm.cmd ci) once while online.'
  );
  process.exit(1);
}

let viteProc = null;
let electronProc = null;
let exiting = false;

function cleanup() {
  if (exiting) return;
  exiting = true;
  if (electronProc && !electronProc.killed) {
    electronProc.kill();
  }
  if (viteProc && !viteProc.killed) {
    viteProc.kill();
  }
}

if (!alreadyRunning) {
  const viteBin = path.join(appDir, 'node_modules', 'vite', 'bin', 'vite.js');
  viteProc = spawn(
    process.execPath,
    [viteBin, '--host', '127.0.0.1', '--port', String(FRONTEND_PORT), '--strictPort'],
    {
      cwd: appDir,
      env: process.env,
      stdio: 'inherit',
      windowsHide: true,
    }
  );

  viteProc.once('exit', (code) => {
    if (!exiting) {
      console.error(`Vite exited unexpectedly with code ${code ?? 1}`);
      cleanup();
      process.exit(code ?? 1);
    }
  });
}

process.on('SIGINT', () => {
  cleanup();
  process.exit(0);
});
process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});

try {
  if (!alreadyRunning) {
    await waitForServer(FRONTEND_URL, 15_000);
  }
  electronProc = spawn(electronExe, ['.'], {
    cwd: appDir,
    env: process.env,
    stdio: 'inherit',
  });
  electronProc.once('exit', (code) => {
    cleanup();
    process.exit(code ?? 0);
  });
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  cleanup();
  process.exit(1);
}
