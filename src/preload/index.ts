/**
 * PRELOAD: the only bridge between the React UI and Electron/Node.
 * The UI can call exactly these functions (as window.pos.xxx) and nothing else,
 * which keeps the app secure.
 */
import { contextBridge, ipcRenderer } from 'electron'
import type { PosBridge, UpdateEvent } from '../shared/types'

const api: PosBridge = {
  chooseBackupCopyFolder:()=>ipcRenderer.invoke('backup:choose-copy-folder'),
  restoreFocus:()=>ipcRenderer.invoke('app:restore-focus'),
  openDiagnostics:()=>ipcRenderer.invoke('app:open-diagnostics'),
  onClosing:(cb)=>{const listener=()=>cb();ipcRenderer.on('app:closing',listener);return()=>ipcRenderer.removeListener('app:closing',listener)},
  openCashDrawer: () => ipcRenderer.invoke('drawer:open'),
  getBootInfo: () => ipcRenderer.invoke('config:get'),
  saveConfig: (changes) => ipcRenderer.invoke('config:save', changes),
  printReceipt: (html) => ipcRenderer.invoke('receipt:print', html),
  listPrinters: () => ipcRenderer.invoke('print:printers'),
  print: (job) => ipcRenderer.invoke('print:job', job),
  listReleases: () => ipcRenderer.invoke('updater:listReleases'),
  installRelease: (tag) => ipcRenderer.invoke('updater:install', tag),
  onUpdateEvent: (cb) => {
    const listener = (_e: unknown, ev: UpdateEvent) => cb(ev)
    ipcRenderer.on('updater:event', listener)
    return () => ipcRenderer.removeListener('updater:event', listener)
  }
}

contextBridge.exposeInMainWorld('pos', api)
