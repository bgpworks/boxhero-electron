import {
  BrowserWindow,
  dialog,
  shell,
  WebContents,
  webContents,
} from "electron";
import log from "electron-log";
import debounce from "lodash/debounce";
import path from "path";

import { MIN_WINDOW_HEIGHT, MIN_WINDOW_WIDTH } from "./constants";
import { processPendingDeepLink } from "./deepLink";
import { openExternalForAuth, shouldOpenForDesktopAuth } from "./desktopAuth";
import type { NavStat, WindowStat } from "./electronAPI";
import { isDev, isWindows } from "./envs";
import { IPC } from "./ipcChannels";
import i18n from "./locales/i18next";
import { getContextMenu } from "./menu";
import { getWindowState, saveWindowState } from "./windowState";

class WindowManager {
  private windows: BoxHeroWindow[] = [];

  open(): BoxHeroWindow {
    const focusedWindow = this.getFocusedWindow();
    const newWindow = new BoxHeroWindow();

    if (focusedWindow) {
      const { x, y } = focusedWindow.getBounds();
      newWindow.setPosition(x + 50, y + 50);
    }

    this.windows.push(newWindow);
    log.debug(`Window opened. [currently ${this.windows.length} windows]`);

    newWindow.once("closed", () => {
      this.windows = this.windows.filter((window) => window !== newWindow);
      log.debug(`Window closed. [currently ${this.windows.length} windows]`);
    });

    return newWindow;
  }

  /** 가장 먼저 열린 창 */
  getFirstWindow(): BoxHeroWindow | undefined {
    return this.windows[0];
  }

  getFocusedWindow() {
    return this.windows.find((window) => window.isFocused());
  }

  /** 타이틀바 페이지의 webContents로 그 창을 찾는다 */
  fromWebContents(contents: WebContents) {
    return this.windows.find((window) => window.webContents === contents);
  }
}

const isBoxHeroHost = (url: URL) =>
  /\.boxhero\.io$/i.test(url.hostname) ||
  (isDev && url.hostname === "localhost");

export class BoxHeroWindow extends BrowserWindow {
  constructor() {
    const { size, position, isMaximized } = getWindowState();

    super({
      ...size,
      ...position,
      show: false,
      minWidth: MIN_WINDOW_WIDTH,
      minHeight: MIN_WINDOW_HEIGHT,
      title: "BoxHero",
      webPreferences: {
        devTools: isDev,
        webviewTag: true,
        preload: path.join(__dirname, "preload.cjs"),
      },
      backgroundColor: "#282c42",
      ...(isWindows ? { frame: false } : { titleBarStyle: "hiddenInset" }),
    });

    this.once("ready-to-show", () => {
      if (isMaximized) {
        this.maximize();
      }
      this.show();
    });

    this.initHistoryGestures();

    this.webContents.on("will-attach-webview", (_event, webPreferences) => {
      webPreferences.preload = path.join(__dirname, "webviewPreload.cjs");
    });

    this.webContents.on("did-attach-webview", (_event, webview) => {
      this.initWebview(webview);
    });

    this.webContents.once("did-finish-load", () => {
      this.initPersistWindowState();
    });

    this.webContents.on("did-finish-load", () => {
      // 타이틀바가 듣기 전에 지나간 변화가 있을 수 있으므로 현재 상태를 전달
      this.syncNavStat();
      this.syncWindowStat();
      this.syncLoading();

      this.setBackgroundColor("transparent");
      processPendingDeepLink();
    });

    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
      this.loadURL(`${MAIN_WINDOW_VITE_DEV_SERVER_URL}/templates/main.html`);
    } else {
      this.loadFile(
        path.join(
          __dirname,
          `../renderer/${MAIN_WINDOW_VITE_NAME}/templates/main.html`
        )
      );
    }
  }

  /** 웹앱이 떠 있는 webview의 webContents. 아직 붙지 않았으면 undefined */
  get webviewContents() {
    return webContents
      .getAllWebContents()
      .find(
        (contents) =>
          contents.getType() === "webview" &&
          contents.hostWebContents === this.webContents
      );
  }

  get windowStat(): WindowStat {
    return {
      isMaximized: this.isMaximized(),
      isFullScreen: this.isFullScreen(),
    };
  }

  private syncNavStat() {
    const history = this.webviewContents?.navigationHistory;

    const navStat: NavStat = {
      canGoBack: history?.canGoBack() ?? false,
      canGoForward: history?.canGoForward() ?? false,
    };

    this.webContents.send(IPC.SYNC_NAV_STAT, navStat);
  }

  private syncWindowStat() {
    this.webContents.send(IPC.SYNC_WINDOW_STAT, this.windowStat);
  }

  private syncLoading() {
    this.webContents.send(
      IPC.SYNC_LOADING,
      this.webviewContents?.isLoading() ?? true
    );
  }

  /** 마우스의 뒤로/앞으로 버튼(Windows)과 트랙패드 스와이프(macOS) */
  private initHistoryGestures() {
    this.on("app-command", (_event, command) => {
      const history = this.webviewContents?.navigationHistory;
      if (command === "browser-backward") history?.goBack();
      if (command === "browser-forward") history?.goForward();
    });

    this.on("swipe", (_event, direction) => {
      const history = this.webviewContents?.navigationHistory;
      if (direction === "left") history?.goBack();
      if (direction === "right") history?.goForward();
    });
  }

  private initWebview(webview: WebContents) {
    webview.on("did-navigate", () => this.syncNavStat());
    webview.on("did-navigate-in-page", () => this.syncNavStat());
    webview.on("did-start-loading", () => this.syncLoading());
    webview.on("did-stop-loading", () => this.syncLoading());

    webview.on("context-menu", (_event, { x, y }) => {
      getContextMenu().popup({ x, y });
    });

    webview.on("will-navigate", (event, url) => {
      const parsedUrl = URL.parse(url);
      if (!parsedUrl || !isBoxHeroHost(parsedUrl)) return;

      if (shouldOpenForDesktopAuth(parsedUrl)) {
        event.preventDefault();
        openExternalForAuth(url);
      }
    });

    webview.setWindowOpenHandler(({ url }) => {
      const parsedUrl = URL.parse(url);
      const opensExternally =
        parsedUrl?.searchParams.get("open_external") === "true" &&
        isBoxHeroHost(parsedUrl);

      if (!opensExternally) return { action: "allow" };

      shell.openExternal(url);
      return { action: "deny" };
    });

    webview.on("did-create-window", (window, { disposition }) => {
      if (disposition === "foreground-tab") {
        const [width, height] = window.getSize();

        window.setMinimumSize(MIN_WINDOW_WIDTH, MIN_WINDOW_HEIGHT);
        window.setSize(
          Math.max(width, MIN_WINDOW_WIDTH),
          Math.max(height, MIN_WINDOW_HEIGHT)
        );
      }

      if (disposition !== "default") {
        window.setMenuBarVisibility(false);
      }

      window.webContents.on("will-prevent-unload", (event) => {
        const choice = dialog.showMessageBoxSync(window, {
          type: "question",
          buttons: [
            i18n.t("window:beforeunload_leave"),
            i18n.t("window:beforeunload_cancel"),
          ],
          defaultId: 0,
          message: i18n.t("window:beforeunload_title"),
          detail: i18n.t("window:beforeunload_message"),
        });

        if (choice === 0) {
          event.preventDefault();
        }
      });
    });
  }

  private saveBounds() {
    const { x, y, width, height } = this.isFullScreen()
      ? this.getNormalBounds()
      : this.getBounds();
    saveWindowState({ position: { x, y }, size: { width, height } });
  }

  private initPersistWindowState() {
    // 전체 화면에서는 isMaximized()가 false이므로, 들어가기 전의 값을 기억해 둔다
    let wasMaximized = this.isMaximized();

    // 최대화 애니메이션 중에는 isMaximized()가 아직 false이므로, 움직임이 멈춘 뒤에 확인한다
    const saveBoundsWhenSettled = debounce(() => {
      // 닫히는 중에도 move, resize가 올 수 있다
      if (this.isDestroyed()) return;
      if (this.isFullScreen()) return;

      wasMaximized = this.isMaximized();
      if (!wasMaximized) this.saveBounds();
    }, 300);

    this.once("close", () => {
      saveBoundsWhenSettled.cancel();

      const isMaximized = this.isFullScreen()
        ? wasMaximized
        : this.isMaximized();
      saveWindowState({ isMaximized });

      // 최대화 상태일 때는 position/size를 저장하지 않음
      // (최대화 상태의 bounds는 OS에 따라 음수 좌표 등 비정상 값일 수 있음)
      if (!isMaximized) this.saveBounds();
    });

    this.on("resize", () => {
      this.syncWindowStat();
      saveBoundsWhenSettled();
    });

    // 옮기자마자 최대화하면 멈춘 뒤에는 최대화 상태라 저장되지 않으므로, 위치는 움직일 때 읽어 둔다
    const savePosition = debounce((x: number, y: number) => {
      saveWindowState({ position: { x, y } });
    }, 300);

    this.on("move", () => {
      saveBoundsWhenSettled();

      if (this.isMaximized() || this.isFullScreen()) return;
      const { x, y } = this.getBounds();
      savePosition(x, y);
    });
  }
}

export const windowManager = new WindowManager();
