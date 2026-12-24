import type { IpcRendererEvent } from "electron";

export interface NavStat {
  canGoBack: boolean;
  canGoForward: boolean;
}

export interface WindowStat {
  isMaximized: boolean;
  isFullScreen: boolean;
}

type SyncListener<T> = (event: IpcRendererEvent, value: T) => void;

/** preload.ts가 타이틀바 페이지에 노출하는 window.electronAPI */
export interface ElectronAPI {
  platform: typeof process.platform;
  navigation: {
    goBack: () => Promise<void>;
    goForward: () => Promise<void>;
    reload: () => Promise<void>;
    onSyncNav: (listener: SyncListener<NavStat>) => void;
    offSyncNav: (listener: SyncListener<NavStat>) => void;
  };
  window: {
    toggleMaximize: () => Promise<void>;
    minimize: () => Promise<void>;
    maximize: () => Promise<void>;
    close: () => Promise<void>;
    getWindowStat: () => Promise<WindowStat>;
    onSyncWindowStat: (listener: SyncListener<WindowStat>) => void;
    offSyncWindowStat: (listener: SyncListener<WindowStat>) => void;
  };
  loading: {
    onSyncLoading: (listener: SyncListener<boolean>) => void;
    offSyncLoading: (listener: SyncListener<boolean>) => void;
  };
  app: {
    openMainMenu: () => Promise<void>;
    openExternal: (url: string) => Promise<void>;
    getLocale: () => Promise<string>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
