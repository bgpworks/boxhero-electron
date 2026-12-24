export const isWindows = process.platform === "win32";
export const isMac = process.platform === "darwin";
export const isDev = process.env.NODE_ENV === "development";
export const isBeta = process.env.DEV_USE_BETA_LANE === "t";

export const FEED_BASE_URL = process.env.FEED_BASE_URL;
