const { app, BrowserWindow, WebContentsView, ipcMain } = require('electron');
const path = require('node:path');

const TOOLBAR_HEIGHT = 76;
let window;
let pageView;

function safeHttpUrl(input) {
  const value = String(input || '').trim();
  if (!value) return null;

  let candidate = value;
  if (!/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(candidate)) {
    candidate = /\s/.test(candidate) || !candidate.includes('.')
      ? `https://www.google.com/search?q=${encodeURIComponent(candidate)}`
      : `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function sendState() {
  if (!window || window.isDestroyed() || !pageView) return;
  window.webContents.send('page:state', {
    canGoBack: pageView.webContents.navigationHistory.canGoBack(),
    canGoForward: pageView.webContents.navigationHistory.canGoForward(),
    isLoading: pageView.webContents.isLoading(),
    url: pageView.webContents.getURL(),
    title: pageView.webContents.getTitle()
  });
}

function updatePageBounds() {
  if (!window || !pageView) return;
  const [width, height] = window.getContentSize();
  pageView.setBounds({
    x: 0,
    y: TOOLBAR_HEIGHT,
    width,
    height: Math.max(0, height - TOOLBAR_HEIGHT)
  });
}

function createWindow() {
  window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 640,
    minHeight: 420,
    title: 'Kiosk Browser',
    backgroundColor: '#f4f6f8',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  pageView = new WebContentsView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });
  window.contentView.addChildView(pageView);
  updatePageBounds();
  window.on('resize', updatePageBounds);
  window.loadFile(path.join(__dirname, 'index.html'));

  const page = pageView.webContents;
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  page.on('will-navigate', (event, url) => {
    if (!safeHttpUrl(url)) event.preventDefault();
  });
  page.on('will-redirect', (event, url) => {
    if (!safeHttpUrl(url)) event.preventDefault();
  });
  page.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));

  for (const event of ['did-navigate', 'did-navigate-in-page', 'page-title-updated', 'did-start-loading', 'did-stop-loading']) {
    page.on(event, sendState);
  }
  page.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.control && input.shift && input.key.toLowerCase() === 'q') {
      event.preventDefault();
      app.quit();
    } else if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
      event.preventDefault();
      page.reload();
    } else if (input.alt && input.key === 'ArrowLeft') {
      event.preventDefault();
      if (page.navigationHistory.canGoBack()) page.navigationHistory.goBack();
    } else if (input.alt && input.key === 'ArrowRight') {
      event.preventDefault();
      if (page.navigationHistory.canGoForward()) page.navigationHistory.goForward();
    }
  });

  window.webContents.on('did-finish-load', sendState);
  window.on('closed', () => {
    pageView = null;
    window = null;
  });

  // Kiosk mode is on by default. Set KIOSK_MODE=false for a normal window during development.
  if (process.env.KIOSK_MODE !== 'false') window.setKiosk(true);
  page.loadURL('https://www.google.com');
}

ipcMain.handle('page:navigate', (_event, input) => {
  const url = safeHttpUrl(input);
  if (!url || !pageView) return { ok: false, error: 'Enter a valid HTTP or HTTPS address.' };
  pageView.webContents.loadURL(url).catch(() => {});
  return { ok: true };
});
ipcMain.handle('page:back', () => {
  if (pageView?.webContents.navigationHistory.canGoBack()) pageView.webContents.navigationHistory.goBack();
});
ipcMain.handle('page:forward', () => {
  if (pageView?.webContents.navigationHistory.canGoForward()) pageView.webContents.navigationHistory.goForward();
});
ipcMain.handle('page:reload', () => pageView?.webContents.reload());
ipcMain.handle('page:home', () => pageView?.webContents.loadURL('https://www.google.com'));

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
