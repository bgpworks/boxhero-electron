import { ipcMain } from "electron";

import { windowManager } from "../window";

const initWindowIPC = () => {
  ipcMain.handle(
    "window/get-stat",
    ({ sender }) => windowManager.fromWebContents(sender)?.windowStat
  );

  ipcMain.handle("window/minimize", ({ sender }) => {
    windowManager.fromWebContents(sender)?.minimize();
  });

  ipcMain.handle("window/maximize", ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    if (!window) return;

    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }
  });

  ipcMain.handle("window/close", ({ sender }) => {
    windowManager.fromWebContents(sender)?.close();
  });

  ipcMain.handle("window/toggle-maximize", ({ sender }) => {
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
