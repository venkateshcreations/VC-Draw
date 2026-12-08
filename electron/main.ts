import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isPackaged = app.isPackaged;
const appRoot = app.getAppPath();
const distDir = path.join(appRoot, 'dist');
const preloadFile = path.join(__dirname, 'preload.cjs');

let win: BrowserWindow | null = null;
const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'VC-Draw — Create. Connect. Visualize.',
    icon: isPackaged ? path.join(distDir, 'icon.png') : path.join(appRoot, 'public/icon.png'),
    webPreferences: {
      preload: preloadFile,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
    autoHideMenuBar: false,
    backgroundColor: '#0f172a',
  });

  win.webContents.on('did-finish-load', () => {
    win?.setTitle('VC-Draw — Create. Connect. Visualize.');
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    const indexPath = path.join(distDir, 'index.html');
    win.loadFile(indexPath);
  }
}

// IPC Handlers
ipcMain.handle('file:open-dialog', async (_, options) => {
  if (!win) return null;
  const result = await dialog.showOpenDialog(win, {
    title: options?.title || 'Open Diagram',
    filters: options?.filters || [
      { name: 'All Supported Formats', extensions: ['vcdraw', 'drawio', 'xml', 'json', 'svg'] },
      { name: 'VC-Draw Diagrams (*.vcdraw)', extensions: ['vcdraw'] },
      { name: 'draw.io Diagrams (*.drawio, *.xml)', extensions: ['drawio', 'xml'] },
      { name: 'Scalable Vector Graphics (*.svg)', extensions: ['svg'] },
      { name: 'JSON Diagram Data (*.json)', extensions: ['json'] },
      { name: 'All Files (*.*)', extensions: ['*'] },
    ],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const filePath = result.filePaths[0];
  const content = await fs.promises.readFile(filePath, 'utf-8');
  return { filePath, content };
});

ipcMain.handle('file:save-dialog', async (_, content, options) => {
  if (!win) return null;
  const result = await dialog.showSaveDialog(win, {
    title: 'Save Diagram',
    defaultPath: options?.defaultPath || 'Untitled.vcdraw',
    filters: options?.filters || [
      { name: 'VC-Draw Diagram (*.vcdraw)', extensions: ['vcdraw'] },
      { name: 'draw.io XML (*.drawio)', extensions: ['drawio'] },
      { name: 'Scalable Vector Graphics (*.svg)', extensions: ['svg'] },
      { name: 'PNG Image (*.png)', extensions: ['png'] },
      { name: 'JPEG Image (*.jpg)', extensions: ['jpg'] },
      { name: 'PDF Document (*.pdf)', extensions: ['pdf'] },
      { name: 'All Files (*.*)', extensions: ['*'] },
    ],
  });

  if (result.canceled || !result.filePath) {
    return null;
  }

  const filePath = result.filePath;
  if (typeof content === 'string') {
    await fs.promises.writeFile(filePath, content, 'utf-8');
  } else {
    await fs.promises.writeFile(filePath, Buffer.from(content));
  }
  return { filePath };
});

ipcMain.handle('file:read', async (_, filePath: string) => {
  return await fs.promises.readFile(filePath, 'utf-8');
});

ipcMain.handle('file:write', async (_, filePath: string, content: string | Uint8Array) => {
  if (typeof content === 'string') {
    await fs.promises.writeFile(filePath, content, 'utf-8');
  } else {
    await fs.promises.writeFile(filePath, Buffer.from(content));
  }
  return true;
});

ipcMain.handle('file:export-pdf', async (_, options) => {
  if (!win) return null;
  const pdfData = await win.webContents.printToPDF({
    landscape: options?.landscape ?? true,
    pageSize: options?.pageSize || 'A4',
    printBackground: true,
  });
  return pdfData;
});

ipcMain.handle('app:print', async () => {
  if (!win) return;
  win.webContents.print({ silent: false, printBackground: true });
});

ipcMain.on('window:minimize', () => {
  win?.minimize();
});

ipcMain.on('window:maximize', () => {
  if (win?.isMaximized()) {
    win.unmaximize();
  } else {
    win?.maximize();
  }
});

ipcMain.on('window:close', () => {
  win?.close();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
    win = null;
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady().then(createWindow);
