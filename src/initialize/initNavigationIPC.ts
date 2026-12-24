import { ipcMain } from "electron";

import { IPC } from "../ipcChannels";
import { windowManager } from "../window";

const initNavigationIPC = () => {
  ipcMain.handle(IPC.GO_BACK, ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    window?.webviewContents?.navigationHistory.goBack();
  });

  ipcMain.handle(IPC.GO_FORWARD, ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    window?.webviewContents?.navigationHistory.goForward();
  });

  ipcMain.handle(IPC.RELOAD, ({ sender }) => {
    const window = windowManager.fromWebContents(sender);
    window?.webviewContents?.reload();
  });
};

export default initNavigationIPC;
