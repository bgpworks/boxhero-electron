import { contextBridge, ipcRenderer } from "electron";

import { IPC } from "./ipcChannels";

const pdfDataPromise = new Promise<string>((resolve) => {
  ipcRenderer.on(IPC.PRINT_PDF_DATA, (_event, data: string) => resolve(data));
});

contextBridge.exposeInMainWorld("labelPrinter", {
  getPdfData: () => pdfDataPromise,
  closeWindow: () => ipcRenderer.send(IPC.CLOSE_PRINT_WINDOW),
});
