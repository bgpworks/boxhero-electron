import { app } from "electron";
import log from "electron-log";
import electronSquirrelStartup from "electron-squirrel-startup";

import { isMac } from "./envs";
import initialize from "./initialize";
import initDesktopAuth from "./initialize/initDesktopAuth";
import { stopLabelPrinter } from "./labelPrinter";
import { windowManager } from "./window";

function main() {
  log.initialize();
  log.errorHandler.startCatching();
  log.transports.file.level = "info";

  log.info("App starting..");

  // Initialize desktop auth (protocol registration, deep link handlers)
  // Must be called before app ready
  if (!initDesktopAuth()) {
    return;
  }

  app.on("ready", async () => {
    await initialize();
    windowManager.open();
  });

  app.on("window-all-closed", () => {
    log.debug("all window closed");

    if (isMac) return;

    app.quit();
  });

  app.on("activate", (_, hasVisibleWindows) => {
    if (hasVisibleWindows) return;

    windowManager.open();
  });

  app.on("before-quit", () => {
    stopLabelPrinter();
  });
}

// NOTE: https://github.com/mongodb-js/electron-squirrel-startup
if (!electronSquirrelStartup) {
  main();
}
