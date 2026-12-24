import { app, ipcMain, shell } from "electron";

import { getMainMenu } from "../menu";

const initAppIPC = () => {
  ipcMain.handle("app/open-main-menu", () => {
    getMainMenu().popup({
      x: 20,
      y: 38,
    });
  });

  ipcMain.handle("app/get-app-locale", () => app.getLocale());

  ipcMain.handle("app/open-external-link", (_, url: string) =>
    shell.openExternal(url)
  );
};

export default initAppIPC;
