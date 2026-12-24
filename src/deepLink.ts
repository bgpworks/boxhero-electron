import { dialog } from "electron";
import log from "electron-log";

import { APP_URL, CUSTOM_PROTOCOL } from "./constants";
import { consumeAuthState, maskAuthParams } from "./desktopAuth";
import i18n from "./locales/i18next";
import { pollUntil, PollingTimeoutError } from "./utils/polling";
import { windowManager } from "./window";

const ALLOWED_ORIGINS = [APP_URL, "https://dev.boxhero.io"];

// 창이나 웹뷰가 없어 처리하지 못한 딥링크. 다음 창이 준비되면 처리
let pendingDeepLink: string | null = null;

/**
 * 딥링크 처리 진입점. 에러는 모두 안에서 처리하므로 기다리지 않아도 된다.
 */
export function handleDeepLink(url: string): void {
  log.info(`Handling deep link: ${maskAuthParams(url)}`);

  const { host, params } = parseDeepLink(url);

  // boxhero://auth?code=xxx&state=xxx
  const code = params?.get("code");
  if (host === "auth" && code) {
    if (!consumeAuthState(params?.get("state") ?? null)) {
      log.error("Auth rejected - state mismatch (possible CSRF attack)");
      dialog.showErrorBox(
        i18n.t("auth:error-title"),
        i18n.t("auth:error-message")
      );
      return;
    }

    log.info("Auth code received and state validated");
    void completeDesktopAuth(code).catch((error) => {
      log.error("Unexpected error in completeDesktopAuth:", error);
    });
    return;
  }

  // boxhero://goto?url=xxx (dev/beta 빌드에서만 활성화)
  if (__ENABLE_GOTO_DEEP_LINK__) {
    const targetUrl = params?.get("url");
    if (host === "goto" && targetUrl) {
      log.info(`Goto deep link received: ${targetUrl}`);
      void goto(targetUrl).catch((error) => {
        log.error("Unexpected error in goto:", error);
      });
      return;
    }
  }

  log.warn(`Unknown deep link: ${maskAuthParams(url)}`);
}

function parseDeepLink(url: string): {
  host?: string;
  params?: URLSearchParams;
} {
  const parsedUrl = URL.parse(url);
  if (parsedUrl?.protocol !== `${CUSTOM_PROTOCOL}:`) return {};

  return { host: parsedUrl.hostname, params: parsedUrl.searchParams };
}

/**
 * 첫 번째 창의 웹뷰를 targetUrl로 이동. 프로덕션 빌드에서는 tree-shaking으로 제거됨
 */
async function goto(targetUrl: string): Promise<void> {
  const saveAsPending = () => {
    pendingDeepLink = `${CUSTOM_PROTOCOL}://goto?url=${encodeURIComponent(targetUrl)}`;
  };
  const window = windowManager.getFirstWindow();

  if (!window) {
    log.warn("No BoxHeroWindow available for goto, saving as pending");
    saveAsPending();
    return;
  }

  try {
    const webview = await pollUntil(() => window.webviewContents);
    webview.loadURL(targetUrl);
    window.focus();
  } catch (error) {
    if (!(error instanceof PollingTimeoutError)) throw error;

    log.warn("Webview not ready for goto, saving as pending");
    saveAsPending();
  }
}

/**
 * 첫 번째 창의 웹뷰를 /desktop-login?code=xxx로 이동해 로그인을 마친다
 */
async function completeDesktopAuth(code: string): Promise<void> {
  // state는 이미 폐기되어 싣지 못한다. 이 링크를 다시 처리하면 인증 오류로 끝난다
  const saveAsPending = () => {
    pendingDeepLink = `${CUSTOM_PROTOCOL}://auth?code=${encodeURIComponent(code)}`;
  };
  const window = windowManager.getFirstWindow();

  if (!window) {
    log.warn("No BoxHeroWindow available to complete auth, waiting for window");
    saveAsPending();
    return;
  }

  try {
    const webview = await pollUntil(() => window.webviewContents);
    const callbackUrl = `${getAppOrigin(webview.getURL())}/desktop-login`;

    // 보안: code 값은 로그에 마스킹
    log.info(`Navigating to auth callback: ${callbackUrl}?code=***`);
    webview.loadURL(`${callbackUrl}?code=${encodeURIComponent(code)}`);
    window.focus();
  } catch (error) {
    if (!(error instanceof PollingTimeoutError)) throw error;

    log.warn("Webview not ready for auth, saving as pending");
    saveAsPending();
  }
}

/** 웹뷰가 보고 있던 BoxHero 서버의 origin. 다른 사이트에 있었다면 기본값 */
function getAppOrigin(currentUrl: string): string {
  const origin = URL.parse(currentUrl)?.origin;

  if (origin && ALLOWED_ORIGINS.includes(origin)) return origin;

  log.warn(`Current origin ${origin} is not allowed, using default`);
  return APP_URL;
}

/**
 * 창과 웹뷰가 준비되기를 기다렸다가 딥링크를 처리 (딥링크로 앱이 켜진 경우)
 */
export async function handleDeepLinkWhenReady(url: string): Promise<void> {
  try {
    await pollUntil(() => windowManager.getFirstWindow()?.webviewContents);
    handleDeepLink(url);
  } catch (error) {
    if (!(error instanceof PollingTimeoutError)) throw error;

    log.warn("Timeout waiting for window, saving as pending deep link");
    pendingDeepLink = url;
  }
}

/**
 * 보류된 딥링크가 있으면 처리. 창의 타이틀바 페이지가 뜰 때마다 호출
 */
export function processPendingDeepLink(): void {
  if (!pendingDeepLink) return;

  const url = pendingDeepLink;
  pendingDeepLink = null;
  log.info("Processing pending deep link");
  handleDeepLink(url);
}
