import { ipcMain } from "electron";

import { windowManager } from "../window";

const initNavigationIPC = () => {
  ipcMain.handle("history/go-back", ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    window?.webviewContents?.navigationHistory.goBack();
  });

  ipcMain.handle("history/go-forward", ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    window?.webviewContents?.navigationHistory.goForward();
  });

  ipcMain.handle("history/reload", ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    window?.webviewContents?.reload();
  });
};

export default initNavigationIPC;
