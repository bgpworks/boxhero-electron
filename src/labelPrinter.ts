import { app } from "electron";
import { spawn, execSync } from "child_process";
import path from "path";
import log from "electron-log";

import { isWindows } from "./envs";

let labelPrinterProcess: ReturnType<typeof spawn> | null = null;

function getBinaryPath(): string {
  const platform = process.platform;
  const binaryName = isWindows ? "label_printer.exe" : "label_printer";

  if (app.isPackaged) {
    return path.join(process.resourcesPath, platform, binaryName);
  }
  return path.join(app.getAppPath(), "resources", "bin", platform, binaryName);
}

export function startLabelPrinter(): Promise<number> {
  const binaryPath = getBinaryPath();
  log.info("[label_printer] Spawning binary:", binaryPath);
  const spawnTime = Date.now();

  return new Promise((resolve, reject) => {
    const child = spawn(binaryPath, [], {
      env: { ...process.env, LABEL_PRINTER_PORT: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    });

    labelPrinterProcess = child;

    let stdoutBuffer = "";

    const timer = setTimeout(() => {
      reject(new Error("Timeout waiting for label_printer port"));
    }, 30000);

    child.stdout.on("data", (data: Buffer) => {
      const str = data.toString();
      log.info("[label_printer stdout]", str.trim());
      stdoutBuffer += str;
      const match = stdoutBuffer.match(/LABEL_PRINTER_PORT=(\d+)/);
      if (match) {
        clearTimeout(timer);
        log.info(`[label_printer] Ready in ${Date.now() - spawnTime}ms`);
        resolve(parseInt(match[1], 10));
      }
    });

    child.stderr.on("data", (data: Buffer) => {
      log.warn("[label_printer stderr]", data.toString());
    });

    child.on("error", (err: Error) => {
      log.error("[label_printer] Failed to start:", err);
      clearTimeout(timer);
      reject(err);
    });

    child.on("exit", (code: number | null, signal: string | null) => {
      log.info(`[label_printer] Exited with code=${code}, signal=${signal}`);
      labelPrinterProcess = null;
      clearTimeout(timer);
      reject(
        new Error(`label_printer exited before providing port (code=${code})`)
      );
    });
  });
}

export function stopLabelPrinter(): void {
  if (!labelPrinterProcess) return;

  const child = labelPrinterProcess;
  labelPrinterProcess = null;

  child.stdout?.removeAllListeners();
  child.stderr?.removeAllListeners();
  child.removeAllListeners();

  if (isWindows) {
    try {
      execSync(`taskkill /pid ${child.pid} /T /F`);
    } catch (_e) {
      // Process may already be dead
    }
  } else {
    child.kill("SIGTERM");
  }
}
