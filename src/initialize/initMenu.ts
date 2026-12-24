import { app, Menu } from "electron";

import { isMac } from "../envs";
import { getDockMenu, getMainMenu } from "../menu";

function initMenu() {
  const appMenu = getMainMenu();
  Menu.setApplicationMenu(appMenu);

  if (isMac && app.dock) {
    const dockMenu = getDockMenu();
    app.dock.setMenu(dockMenu);
  }
}

export default initMenu;
