/** 메인 프로세스와 preload가 함께 쓰는 IPC 채널 이름 */
export const IPC = {
  // 타이틀바 -> 메인
  GO_BACK: "history/go-back",
  GO_FORWARD: "history/go-forward",
  RELOAD: "history/reload",
  TOGGLE_MAXIMIZE: "window/toggle-maximize",
  MINIMIZE: "window/minimize",
  MAXIMIZE: "window/maximize",
  CLOSE: "window/close",
  GET_WINDOW_STAT: "window/get-stat",
  OPEN_MAIN_MENU: "app/open-main-menu",
  OPEN_EXTERNAL_LINK: "app/open-external-link",
  GET_APP_LOCALE: "app/get-app-locale",

  // 메인 -> 타이틀바
  SYNC_NAV_STAT: "sync/nav-stat",
  SYNC_WINDOW_STAT: "sync/window-stat",
  SYNC_LOADING: "sync/loading",

  // 라벨 인쇄
  PRINT_LABEL: "label-printer/print",
  PRINT_PDF_DATA: "label-printer/pdf-data",
  CLOSE_PRINT_WINDOW: "label-printer/close-window",
} as const;
