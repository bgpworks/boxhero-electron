import { ipcMain } from "electron";

import { IPC } from "../ipcChannels";
import { windowManager } from "../window";

const initWindowIPC = () => {
  ipcMain.handle(
    IPC.GET_WINDOW_STAT,
    ({ sender }) => windowManager.fromWebContents(sender)?.windowStat
  );

  ipcMain.handle(IPC.MINIMIZE, ({ sender }) => {
    windowManager.fromWebContents(sender)?.minimize();
  });

  ipcMain.handle(IPC.MAXIMIZE, ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    if (!window) return;

    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }
  });

  ipcMain.handle(IPC.CLOSE, ({ sender }) => {
    windowManager.fromWebContents(sender)?.close();
  });

  ipcMain.handle(IPC.TOGGLE_MAXIMIZE, ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    if (!window) return;

    if (window.isFullScreen()) {
      window.setFullScreen(false);
    } else if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }
  });
};

export default initWindowIPC;
