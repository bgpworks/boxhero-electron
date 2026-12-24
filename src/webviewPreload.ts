import { contextBridge, ipcRenderer } from "electron";

import { IPC } from "./ipcChannels";

contextBridge.exposeInMainWorld("labelPrinter", {
  print: (pdfBase64: string) => ipcRenderer.invoke(IPC.PRINT_LABEL, pdfBase64),
});
