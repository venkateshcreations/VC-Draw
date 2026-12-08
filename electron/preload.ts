import { contextBridge, ipcRenderer } from 'electron';

export interface FileFilter {
  name: string;
  extensions: string[];
}

export interface ElectronAPI {
  openFileDialog: (options?: { title?: string; filters?: FileFilter[] }) => Promise<{ filePath: string; content: string } | null>;
  saveFileDialog: (content: string | Uint8Array, options?: { defaultPath?: string; filters?: FileFilter[] }) => Promise<{ filePath: string } | null>;
  readFile: (filePath: string) => Promise<string>;
  writeFile: (filePath: string, content: string | Uint8Array) => Promise<boolean>;
  exportToPDF: (options?: { landscape?: boolean; pageSize?: string }) => Promise<Uint8Array | null>;
  print: () => Promise<void>;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  isElectron: boolean;
}

const electronAPI: ElectronAPI = {
  openFileDialog: (options) => ipcRenderer.invoke('file:open-dialog', options),
  saveFileDialog: (content, options) => ipcRenderer.invoke('file:save-dialog', content, options),
  readFile: (filePath) => ipcRenderer.invoke('file:read', filePath),
  writeFile: (filePath, content) => ipcRenderer.invoke('file:write', filePath, content),
  exportToPDF: (options) => ipcRenderer.invoke('file:export-pdf', options),
  print: () => ipcRenderer.invoke('app:print'),
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  isElectron: true,
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
