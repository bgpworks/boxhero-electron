import { app, BrowserWindow, ipcMain, WebContents } from "electron";
import log from "electron-log";
import path from "path";

import { IPC } from "../ipcChannels";
import { startLabelPrinter } from "../labelPrinter";
import i18n from "../locales/i18next";

const initLabelPrinter = async () => {
  let port: number | null = null;
  try {
    port = await startLabelPrinter();
    log.info("[main] label_printer started successfully on port", port);
  } catch (err) {
    log.error("[main] Failed to start label_printer:", err);
  }

  ipcMain.handle(IPC.PRINT_LABEL, (event, pdfBase64: string) => {
    if (!port) throw new Error(i18n.t("labelPrinter:error_not_started"));

    return openPrintWindow(event.sender, port, pdfBase64);
  });
};

/** 인쇄 창을 열고, 창이 닫히면 끝난다 */
const openPrintWindow = async (
  sender: WebContents,
  port: number,
  pdfBase64: string
) => {
  const parentWindow = BrowserWindow.fromWebContents(
    sender.hostWebContents ?? sender
  );

  const printWindow = new BrowserWindow({
    width: 800,
    height: 600,
    show: false,
    title: "Print",
    autoHideMenuBar: true,
    parent: parentWindow || undefined,
    modal: !!parentWindow,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "printPreload.cjs"),
    },
  });

  printWindow.once("ready-to-show", () => {
    printWindow.show();
  });

  printWindow.webContents.ipc.on(IPC.CLOSE_PRINT_WINDOW, () => {
    printWindow.close();
  });

  printWindow.webContents.on("before-input-event", (_event, input) => {
    if (input.key === "Escape") {
      printWindow.close();
    }
  });

  printWindow.webContents.on("did-finish-load", () => {
    printWindow.webContents.send(IPC.PRINT_PDF_DATA, pdfBase64);
  });

  const [langCookie] = await sender.session.cookies.get({
    name: "lang",
    domain: new URL(sender.getURL()).hostname,
  });
  const locale = langCookie?.value ?? app.getLocale();
  printWindow.loadURL(`http://127.0.0.1:${port}/print?locale=${locale}`);

  return new Promise<void>((resolve) => {
    printWindow.on("closed", () => resolve());
  });
};

export default initLabelPrinter;
