import { shell } from "electron";
import crypto from "crypto";
import log from "electron-log";

// CSRF 보호를 위해, 외부 브라우저로 보낸 state를 딥링크로 돌아올 때까지 보관
let pendingAuthState: string | null = null;

/**
 * URL이 외부 브라우저에서 열려야 하는 데스크탑 인증 URL인지 확인
 */
export function shouldOpenForDesktopAuth(url: URL): boolean {
  return url.pathname === "/desktop-auth";
}

/**
 * state 파라미터를 붙여 인증 URL을 외부 브라우저로 열기
 */
export function openExternalForAuth(url: string): void {
  const state = crypto.randomBytes(16).toString("hex");
  pendingAuthState = state;

  const urlWithState = new URL(url);
  urlWithState.searchParams.set("state", state);

  log.info(
    `Opening external browser for auth: ${maskAuthParams(urlWithState.toString())}`
  );
  shell.openExternal(urlWithState.toString());
}

/**
 * 받은 state가 보관하던 state와 같은지 확인하고, 보관하던 state는 폐기한다
 */
export function consumeAuthState(receivedState: string | null): boolean {
  const isValid = isPendingAuthState(receivedState);
  pendingAuthState = null;

  return isValid;
}

function isPendingAuthState(receivedState: string | null): boolean {
  if (receivedState === null) {
    log.error("No state parameter received - rejecting");
    return false;
  }

  if (pendingAuthState === null) {
    log.error("No pending auth state - possible replay attack");
    return false;
  }

  // 길이가 다르면 timing-safe 비교 불가
  if (pendingAuthState.length !== receivedState.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(pendingAuthState),
    Buffer.from(receivedState)
  );
}

/**
 * 로그용으로 URL에서 code와 state를 마스킹
 */
export function maskAuthParams(url: string): string {
  const parsedUrl = URL.parse(url);
  if (!parsedUrl) return url;

  for (const name of ["code", "state"]) {
    if (parsedUrl.searchParams.has(name)) {
      parsedUrl.searchParams.set(name, "***");
    }
  }

  return parsedUrl.toString();
}
