const platform = window.electronAPI.platform;
export const isWindows = platform === "win32";
export const isMac = platform === "darwin";
