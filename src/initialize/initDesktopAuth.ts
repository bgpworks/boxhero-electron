import { app } from "electron";
import log from "electron-log";
import path from "path";

import { CUSTOM_PROTOCOL } from "../constants";
import { handleDeepLink, handleDeepLinkWhenReady } from "../deepLink";
import { maskAuthParams } from "../desktopAuth";
import { isMac } from "../envs";
import i18n from "../locales/i18next";
import { windowManager } from "../window";

function registerProtocol() {
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(CUSTOM_PROTOCOL, process.execPath, [
        path.resolve(process.argv[1]),
      ]);
    }
  } else {
    app.setAsDefaultProtocolClient(CUSTOM_PROTOCOL);
  }
}

function getDeepLinkFromArgs(args: string[]): string | undefined {
  return args.find((arg) => arg.startsWith(`${CUSTOM_PROTOCOL}://`));
}

/** macOS는 앱이 켜져 있든 아니든 딥링크를 open-url 이벤트로 전달한다 */
function listenOpenUrl() {
  app.on("open-url", (event, url) => {
    event.preventDefault();
    log.debug(`Received open-url event: ${maskAuthParams(url)}`);

    // 딥링크로 앱이 켜지면 번역을 불러오기 전에 온다
    if (i18n.isInitialized) {
      handleDeepLink(url);
    } else {
      handleColdStartLink(url);
    }
  });
}

/** Windows와 Linux는 딥링크를 실행 인자로 전달한다 */
function listenLaunchArgs() {
  app.on("second-instance", (_, commandLine) => {
    log.debug("Second instance detected");

    const deepLinkUrl = getDeepLinkFromArgs(commandLine);
    if (deepLinkUrl) {
      handleDeepLink(deepLinkUrl);
    }

    const window = windowManager.getFirstWindow();
    if (!window) return;

    if (window.isMinimized()) {
      window.restore();
    }
    window.focus();
  });

  app.once("ready", () => {
    const deepLinkUrl = getDeepLinkFromArgs(process.argv);
    if (deepLinkUrl) handleColdStartLink(deepLinkUrl);
  });
}

function handleColdStartLink(url: string) {
  log.info(`Cold start with deep link: ${maskAuthParams(url)}`);
  void handleDeepLinkWhenReady(url).catch((error) => {
    log.error("Unexpected error in handleDeepLinkWhenReady:", error);
  });
}

/**
 * 데스크탑 인증 초기화 (app ready 전에 호출해야 함)
 * @returns false면 앱 종료 필요 (다른 인스턴스가 이미 실행 중)
 */
function initDesktopAuth(): boolean {
  log.info("Initializing desktop auth...");

  registerProtocol();

  if (isMac) {
    listenOpenUrl();
  } else {
    if (!app.requestSingleInstanceLock()) {
      log.info("Another instance is running, quitting...");
      app.quit();
      return false;
    }

    listenLaunchArgs();
  }

  log.info("Desktop auth module initialized");
  return true;
}

export default initDesktopAuth;
