import { autoUpdater, dialog } from "electron";
import log from "electron-log";
import ms from "ms";
import os from "os";

import packageInfo from "../package.json";
import { isMac } from "./envs";
import i18n from "./locales/i18next";

type UpdateState =
  | "pending"
  | "checking"
  | "error"
  | "available"
  | "not-available"
  | "downloaded";

const USER_AGENT = `${packageInfo.name}/${
  packageInfo.version
} (${os.platform()}: ${os.arch()})`;

class Updater {
  private intervalID?: NodeJS.Timeout;
  private downloadedReleaseName = "";
  private isAlarmOpen = false;
  private state: UpdateState = "pending";

  public start(feedBaseURL: string) {
    const headers = { "User-Agent": USER_AGENT };

    autoUpdater.setFeedURL(
      isMac
        ? { serverType: "json", url: `${feedBaseURL}/RELEASES.json`, headers }
        : { url: feedBaseURL, headers }
    );

    log.info(`feedURL: ${autoUpdater.getFeedURL()}`);
    log.info(`userAgent: ${USER_AGENT}`);

    this.trackState();
    this.openAlarmOnDownload();
    this.watch();
  }

  public checkForUpdates() {
    if (this.state === "downloaded") {
      log.info(
        `The update has already been downloaded(${this.downloadedReleaseName}). Displaying the update notification window.`
      );
      this.openUpdateAlarm();
    }

    if (!["checking", "available"].includes(this.state)) {
      autoUpdater.checkForUpdates();
    }
  }

  private trackState() {
    const changeTo =
      (state: UpdateState) =>
      (...args: unknown[]) => {
        log.info(`Update state changed. ${this.state} -> ${state}`);
        this.state = state;

        if (state === "error") {
          log.error(...args);
        }
      };

    autoUpdater.on("error", changeTo("error"));
    autoUpdater.on("checking-for-update", changeTo("checking"));
    autoUpdater.on("update-available", changeTo("available"));
    autoUpdater.on("update-not-available", changeTo("not-available"));
    autoUpdater.on("update-downloaded", changeTo("downloaded"));
  }

  private openAlarmOnDownload() {
    autoUpdater.on(
      "update-downloaded",
      (event, releaseNotes, releaseName, releaseDate, updateURL) => {
        log.info("An update has been downloaded.", [
          event,
          releaseNotes,
          releaseName,
          releaseDate,
          updateURL,
        ]);

        this.downloadedReleaseName = releaseName;
        this.openUpdateAlarm();
      }
    );
  }

  private watch() {
    this.stopWatch();

    this.checkForUpdates();

    this.intervalID = setInterval(() => {
      this.checkForUpdates();
    }, ms("5 minutes"));

    log.info("Started watching for updates...");
  }

  private stopWatch() {
    clearInterval(this.intervalID);
    this.intervalID = undefined;

    log.info("Stopped watching for updates.");
  }

  private async openUpdateAlarm() {
    if (this.isAlarmOpen) return;

    this.isAlarmOpen = true;

    const { response } = await dialog.showMessageBox({
      type: "info",
      buttons: [i18n.t("updater:btn-restart"), i18n.t("updater:btn-later")],
      cancelId: 1, // 없으면 Esc나 창 닫기가 첫 버튼인 재시작으로 처리된다
      title: i18n.t("updater:title"),
      message: this.downloadedReleaseName,
      detail: i18n.t("updater:description"),
    });

    this.isAlarmOpen = false;

    if (response === 1) return;

    autoUpdater.quitAndInstall();
  }
}

export const updater = new Updater();
