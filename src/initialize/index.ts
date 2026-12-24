import { app } from "electron";

import { initI18n } from "../locales/i18next";
import initAppIPC from "./initAppIPC";
import initGoogleAuth from "./initGoogleAuth";
import initLabelPrinter from "./initLabelPrinter";
import initMenu from "./initMenu";
import initNavigationIPC from "./initNavigationIPC";
import initUpdater from "./initUpdater";
import initWindowIPC from "./initWindowIPC";

async function initialize() {
  await initI18n(app.getLocale());
  initMenu();

  initAppIPC();
  initWindowIPC();
  initNavigationIPC();

  initGoogleAuth();
  initUpdater();
  initLabelPrinter();
}

export default initialize;
