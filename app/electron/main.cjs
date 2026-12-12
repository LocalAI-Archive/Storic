'use strict';

const { app, BrowserWindow, session } = require('electron');
const path = require('node:path');

function parsePort(raw, fallback) {
  const val = raw ? String(raw).trim() : String(fallback);
  if (!/^[1-9][0-9]{0,4}$/.test(val)) {
    throw new Error(`Invalid loopback port: ${val}`);
  }
  const num = Number.parseInt(val, 10);
  if (num < 1 || num > 65535) {
    throw new Error(`Port out of range: ${num}`);
  }
  return num;
}

const FRONTEND_PORT = parsePort(process.env.FRONTEND_PORT, 5173);
const BACKEND_PORT = parsePort(process.env.BACKEND_PORT, 8000);
const FRONTEND_ORIGIN = `http://127.0.0.1:${FRONTEND_PORT}`;
const BACKEND_ORIGIN = `http://127.0.0.1:${BACKEND_PORT}`;
const ICON_PATH = path.join(
  __dirname,
  '..',
  'public',
  process.platform === 'win32' ? 'logo-mark.ico' : 'logo-mark.png'
);
const IS_SMOKE_TEST = process.env.STORIC_SMOKE_TEST === '1';

const DOC_FILE_RE = new RegExp(`^http://127\\.0\\.0\\.1:${BACKEND_PORT}/api/documents/[A-Za-z0-9_-]+/file(?:#.*)?$`);
const BLOB_DOC_RE = new RegExp(`^blob:http://127\\.0\\.0\\.1:${FRONTEND_PORT}/[0-9a-fA-F-]+(?:#.*)?$`);

// Disable Chromium telemetry, updates, and proxy routing for strict local isolation.
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('no-proxy-server');

function hardenedWebPreferences() {
  return {
    contextIsolation: true,
    nodeIntegration: false,
    nodeIntegrationInWorker: false,
    nodeIntegrationInSubFrames: false,
    sandbox: true,
    webSecurity: true,
    allowRunningInsecureContent: false,
    webviewTag: false,
    navigateOnDragDrop: false,
    spellcheck: false,
  };
}

function isAllowedRequestUrl(url) {
  return (
    url === FRONTEND_ORIGIN ||
    url.startsWith(`${FRONTEND_ORIGIN}/`) ||
    url.startsWith(`ws://127.0.0.1:${FRONTEND_PORT}/`) ||
    url === BACKEND_ORIGIN ||
    url.startsWith(`${BACKEND_ORIGIN}/`) ||
    url.startsWith(`blob:${FRONTEND_ORIGIN}/`) ||
    url.startsWith('data:') ||
    url.startsWith('chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/')
  );
}

function isAllowedTopNavigation(url) {
  return url === FRONTEND_ORIGIN || url.startsWith(`${FRONTEND_ORIGIN}/`);
}

function isAllowedSubframeNavigation(url) {
  return (
    url === 'about:blank' ||
    isAllowedTopNavigation(url) ||
    BLOB_DOC_RE.test(url) ||
    DOC_FILE_RE.test(url)
  );
}

function openDocumentPreviewWindow(url) {
  const previewWin = new BrowserWindow({
    width: 1080,
    height: 820,
    minWidth: 720,
    minHeight: 540,
    title: 'Storic — Document Preview',
    backgroundColor: '#121315',
    autoHideMenuBar: true,
    icon: ICON_PATH,
    webPreferences: hardenedWebPreferences(),
  });
  previewWin.setMenuBarVisibility(false);
  // Use the same local renderer as the modal, including for cited pages.
  void previewWin.loadURL(`${FRONTEND_ORIGIN}/#preview=${encodeURIComponent(url)}`);
}

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-navigate', (event, url) => {
    if (!isAllowedTopNavigation(url)) {
      event.preventDefault();
    }
  });

  contents.on('will-frame-navigate', (event) => {
    if (!isAllowedSubframeNavigation(event.url)) {
      event.preventDefault();
    }
  });

  contents.setWindowOpenHandler(({ url }) => {
    if (DOC_FILE_RE.test(url) || BLOB_DOC_RE.test(url)) {
      openDocumentPreviewWindow(url);
    }
    return { action: 'deny' };
  });
});

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    show: !IS_SMOKE_TEST,
    title: 'Storic',
    backgroundColor: '#0F0F11',
    autoHideMenuBar: true,
    icon: ICON_PATH,
    webPreferences: hardenedWebPreferences(),
  });

  win.setMenuBarVisibility(false);

  if (IS_SMOKE_TEST) {
    const timer = setTimeout(() => {
      console.error('ELECTRON_SMOKE_TIMEOUT');
      app.exit(1);
    }, 15_000);

    win.webContents.on('did-fail-load', (_e, code, desc) => {
      clearTimeout(timer);
      console.error(`ELECTRON_SMOKE_LOAD_FAILED: ${code} ${desc}`);
      app.exit(1);
    });

    win.webContents.once('did-finish-load', async () => {
      try {
        // Give React one macrotask to flush initial mount.
        await new Promise((r) => setTimeout(r, 350));
        const probe = await win.webContents.executeJavaScript(
          "({ title: document.title, rootLen: (document.getElementById('root')?.innerHTML || '').length })"
        );
        clearTimeout(timer);
        if (!probe || !String(probe.title).includes('Storic') || Number(probe.rootLen) < 100) {
          console.error('ELECTRON_SMOKE_INVALID_DOM', JSON.stringify(probe));
          app.exit(1);
          return;
        }
        console.log('ELECTRON_SMOKE_OK', JSON.stringify(probe));
        app.exit(0);
      } catch (err) {
        clearTimeout(timer);
        console.error('ELECTRON_SMOKE_EVAL_ERROR', err);
        app.exit(1);
      }
    });
  }

  void win.loadURL(FRONTEND_ORIGIN);
}

app.whenReady().then(() => {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  ses.setPermissionCheckHandler(() => false);

  ses.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: !isAllowedRequestUrl(details.url) });
  });

  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' blob: ${BACKEND_ORIGIN} ws://127.0.0.1:${FRONTEND_PORT}`,
    `frame-src ${BACKEND_ORIGIN} blob:`,
    `object-src ${BACKEND_ORIGIN} blob:`,
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  ses.webRequest.onHeadersReceived(
    { urls: [`${FRONTEND_ORIGIN}/*`] },
    (details, callback) => {
      const responseHeaders = { ...details.responseHeaders };
      responseHeaders['Content-Security-Policy'] = [csp];
      callback({ responseHeaders });
    }
  );

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

// A crashed GPU process restarts on its own and the window goes black for a moment.
// Log it, so a reported flicker can be told apart from a rendering issue in the page.
app.on('child-process-gone', (_event, details) => {
  if (details.type === 'GPU') {
    console.error(`[storic] GPU process gone: ${details.reason} (exit code ${details.exitCode})`);
  }
});

app.on('render-process-gone', (_event, _contents, details) => {
  console.error(`[storic] Renderer gone: ${details.reason} (exit code ${details.exitCode})`);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
