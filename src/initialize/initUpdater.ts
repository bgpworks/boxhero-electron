import { app } from "electron";

import { FEED_BASE_URL, isBeta } from "../envs";
import { updater } from "../updater";

function initUpdater() {
  if (!app.isPackaged) return;

  const prefix = isBeta ? `${process.platform}-beta` : process.platform;

  updater.start(`${FEED_BASE_URL}/${prefix}`);
}

export default initUpdater;
