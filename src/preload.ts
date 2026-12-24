import { contextBridge, ipcRenderer } from "electron";

import type { ElectronAPI } from "./electronAPI";
import { IPC } from "./ipcChannels";

const api: ElectronAPI = {
  platform: process.platform,
  navigation: {
    goBack: () => ipcRenderer.invoke(IPC.GO_BACK),
    goForward: () => ipcRenderer.invoke(IPC.GO_FORWARD),
    reload: () => ipcRenderer.invoke(IPC.RELOAD),
    onSyncNav: (listener) => ipcRenderer.on(IPC.SYNC_NAV_STAT, listener),
    offSyncNav: (listener) => ipcRenderer.off(IPC.SYNC_NAV_STAT, listener),
  },
  window: {
    toggleMaximize: () => ipcRenderer.invoke(IPC.TOGGLE_MAXIMIZE),
    minimize: () => ipcRenderer.invoke(IPC.MINIMIZE),
    maximize: () => ipcRenderer.invoke(IPC.MAXIMIZE),
    close: () => ipcRenderer.invoke(IPC.CLOSE),
    getWindowStat: () => ipcRenderer.invoke(IPC.GET_WINDOW_STAT),
    onSyncWindowStat: (listener) =>
      ipcRenderer.on(IPC.SYNC_WINDOW_STAT, listener),
    offSyncWindowStat: (listener) =>
      ipcRenderer.off(IPC.SYNC_WINDOW_STAT, listener),
  },
  loading: {
    onSyncLoading: (listener) => ipcRenderer.on(IPC.SYNC_LOADING, listener),
    offSyncLoading: (listener) => ipcRenderer.off(IPC.SYNC_LOADING, listener),
  },
  app: {
    openMainMenu: () => ipcRenderer.invoke(IPC.OPEN_MAIN_MENU),
    openExternal: (url) => ipcRenderer.invoke(IPC.OPEN_EXTERNAL_LINK, url),
    getLocale: () => ipcRenderer.invoke(IPC.GET_APP_LOCALE),
  },
};

contextBridge.exposeInMainWorld("electronAPI", api);
