import { app, ipcMain, shell } from "electron";

import { IPC } from "../ipcChannels";
import { getMainMenu } from "../menu";

const initAppIPC = () => {
  ipcMain.handle(IPC.OPEN_MAIN_MENU, () => {
    getMainMenu().popup({
      x: 20,
      y: 38,
    });
  });

  ipcMain.handle(IPC.GET_APP_LOCALE, () => app.getLocale());

  ipcMain.handle(IPC.OPEN_EXTERNAL_LINK, (_, url: string) =>
    shell.openExternal(url)
  );
};

export default initAppIPC;
