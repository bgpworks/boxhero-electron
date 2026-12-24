import fs from "fs";
import dotenv from "dotenv";
import path from "path";

import { MakerDMG } from "@electron-forge/maker-dmg";
import { MakerSquirrel } from "@electron-forge/maker-squirrel";
import { MakerZIP } from "@electron-forge/maker-zip";
import { VitePlugin } from "@electron-forge/plugin-vite";
import { PublisherGitHub } from "@electron-forge/publisher-github";
import { PublisherS3 } from "@electron-forge/publisher-s3";

import type { ForgeConfig } from "@electron-forge/shared-types";
import type { PackagerWindowsSignOptions } from "@electron/packager";

dotenv.config();

// win32
const AZURE_METADATA_JSON = path.join(__dirname, "azure.metadata.json");
const windowsSign: PackagerWindowsSignOptions = {
  signToolPath: process.env.SIGNTOOL_PATH,
  signWithParams: `/v /debug /dlib ${process.env.AZURE_CODE_SIGNING_DLIB} /dmdf ${AZURE_METADATA_JSON}`,
  timestampServer: "http://timestamp.acs.microsoft.com",
  hashes: ["sha256"] as unknown as PackagerWindowsSignOptions["hashes"],
  debug: false,
};

// darwin
const APPLE_APP_BUNDLE_ID = process.env["APPLE_APP_BUNDLE_ID"] ?? "";
const APPLE_CERTIFICATE_IDENTITY =
  process.env["APPLE_CERTIFICATE_IDENTITY"] ?? "";
const APPLE_API_KEY_ID = process.env["APPLE_API_KEY_ID"] ?? "";
const APPLE_API_ISSUER = process.env["APPLE_API_ISSUER"] ?? "";
const FEED_BASE_URL = process.env["FEED_BASE_URL"] ?? "";

// r2
const R2_ACCESS_KEY_ID = process.env["R2_ACCESS_KEY_ID"] ?? "";
const R2_SECRET_ACCESS_KEY = process.env["R2_SECRET_ACCESS_KEY"] ?? "";
const R2_DEFAULT_REGION = process.env["R2_DEFAULT_REGION"] ?? "auto";
const R2_BUCKET = process.env["R2_BUCKET"] ?? "boxhero-desktop";
const R2_ENDPOINT =
  process.env["R2_ENDPOINT"] ??
  "https://4581e8ae53759accbfac5449017db485.r2.cloudflarestorage.com";

// dev
const skipSign = process.env["DEV_SKIP_SIGN"] === "t";
const isBeta = process.env["DEV_USE_BETA_LANE"] === "t";

const appName = isBeta ? `BoxHero-beta` : "BoxHero";
const prefix = isBeta ? `${process.platform}-beta` : `${process.platform}`;

// 앱이 피드(RELEASES*)를 주기적으로 확인하므로, 피드는 가리키는 파일이 모두 올라간 뒤에 올린다.
class FeedLastPublisherS3 extends PublisherS3 {
  async publish(options: Parameters<PublisherS3["publish"]>[0]) {
    for (const isFeed of [false, true]) {
      await super.publish({
        ...options,
        makeResults: options.makeResults.map((result) => ({
          ...result,
          artifacts: result.artifacts.filter(
            (file) => path.basename(file).startsWith("RELEASES") === isFeed
          ),
        })),
      });
    }
  }
}

const config: ForgeConfig = {
  packagerConfig: {
    name: appName,
    icon: "./build/icon",
    appBundleId: APPLE_APP_BUNDLE_ID,
    extraResource: [
      path.resolve(__dirname, "resources", "bin", process.platform),
    ],
    osxUniversal: {
      x64ArchFiles: "Contents/Resources/darwin/**",
    },
    ...(!skipSign
      ? {
          osxSign: {
            identity: APPLE_CERTIFICATE_IDENTITY,
            type: "distribution",
            identityValidation: true,
            optionsForFile: (filePath: string) => {
              if (filePath.endsWith("label_printer")) {
                return {
                  entitlements: path.resolve(
                    __dirname,
                    "build/entitlements.plist"
                  ),
                };
              }
              return {};
            },
          },
          osxNotarize: {
            appleApiKey: `./AuthKey_${APPLE_API_KEY_ID}.p8`,
            appleApiKeyId: APPLE_API_KEY_ID,
            appleApiIssuer: APPLE_API_ISSUER,
          },
          windowsSign,
        }
      : {}),
    appCategoryType: "public.app-category.business",
    protocols: [
      {
        name: "BoxHero",
        schemes: ["boxhero"],
      },
    ],
  },
  hooks: {
    postMake: async (_config, makeResults) => {
      for (const result of makeResults) {
        const setupExe = result.artifacts.find((a) => a.endsWith("Setup.exe"));
        if (setupExe) {
          // Copy "BoxHero-x.y.z Setup.exe" as "BoxHero.exe" so that
          // the latest version is always available at a stable URL.
          const fixedName = path.join(path.dirname(setupExe), `${appName}.exe`);
          fs.copyFileSync(setupExe, fixedName);
          result.artifacts.push(fixedName);
        }
      }
      return makeResults;
    },
  },
  rebuildConfig: {},
  makers: [
    // @ts-expect-error - electron-winstaller still uses the windows-sign 1.x types
    new MakerSquirrel({
      name: appName,
      ...(skipSign ? {} : { windowsSign }),
      iconUrl:
        "https://github.com/bgpworks/boxhero-electron/blob/main/build/icon.ico?raw=true",
      setupIcon: path.resolve(__dirname, "./build/icon.ico"),
      loadingGif: path.resolve(__dirname, "./build/loading.gif"),
    }),
    new MakerZIP({
      macUpdateManifestBaseUrl: `${FEED_BASE_URL}/${prefix}`,
    }),
    new MakerDMG({
      name: appName,
      icon: path.resolve(__dirname, "./build/icon.icns"),
      background: path.resolve(__dirname, "./build/dmg-bg.png"),
      iconSize: 62,
      overwrite: true,
      additionalDMGOptions: {
        "background-color": "#ecf1f9",
        window: {
          size: { width: 560, height: 400 },
          position: { x: 200, y: 120 },
        },
      },
      contents: (opts) => [
        {
          type: "file",
          path: (opts as { appPath: string }).appPath,
          x: 164,
          y: 200,
        },
        {
          type: "link",
          path: "/Applications",
          x: 409,
          y: 200,
        },
      ],
    }),
  ],
  publishers: [
    new PublisherGitHub({
      repository: { owner: "bgpworks", name: "boxhero-electron" },
      tagPrefix: isBeta ? "beta-" : "",
      prerelease: true,
      draft: true,
    }),
    new FeedLastPublisherS3({
      bucket: R2_BUCKET,
      region: R2_DEFAULT_REGION,
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
      endpoint: R2_ENDPOINT,
      keyResolver({ fileName }) {
        return `${prefix}/${fileName}`;
      },
      public: true,
    }),
  ],
  plugins: [
    new VitePlugin({
      // `build` can specify multiple entry builds, which can be Main process, Preload scripts, Worker process, etc.
      // If you are familiar with Vite configuration, it will look really familiar.
      build: [
        {
          // `entry` is just an alias for `build.lib.entry` in the corresponding file of `config`.
          entry: "src/main.ts",
          config: "vite.main.config.ts",
        },
        {
          entry: "src/preload.ts",
          config: "vite.preload.config.ts",
          target: "preload",
        },
        {
          entry: "src/printPreload.ts",
          config: "vite.preload.config.ts",
          target: "preload",
        },
        {
          entry: "src/webviewPreload.ts",
          config: "vite.preload.config.ts",
          target: "preload",
        },
      ],
      renderer: [
        {
          name: "main_window",
          config: "vite.renderer-main.config.ts",
        },
      ],
    }),
  ],
};

export default config;
