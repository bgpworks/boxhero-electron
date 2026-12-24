import {
  app,
  dialog,
  Menu,
  MenuItemConstructorOptions,
  Notification,
  shell,
} from "electron";

import { isBeta, isDev, isMac, isWindows } from "./envs";
import i18n from "./locales/i18next";
import { updater } from "./updater";
import { BoxHeroWindow, windowManager } from "./window";

const getContextMenuTemplate = (): MenuItemConstructorOptions[] => {
  return [
    { label: i18n.t("menu:ctx_undo"), role: "undo" },
    { label: i18n.t("menu:ctx_redo"), role: "redo" },
    { type: "separator" },
    { label: i18n.t("menu:ctx_cut"), role: "cut" },
    { label: i18n.t("menu:ctx_copy"), role: "copy" },
    { label: i18n.t("menu:ctx_paste"), role: "paste" },
    { type: "separator" },
    { label: i18n.t("menu:ctx_select_all"), role: "selectAll" },
  ];
};

export const getContextMenu = () => {
  return Menu.buildFromTemplate(getContextMenuTemplate());
};

export const getDockMenu = () => {
  return Menu.buildFromTemplate([
    {
      label: i18n.t("menu:file_new_window"),
      click: () => windowManager.open(),
      accelerator: "CommandOrControl+o",
    },
  ]);
};

const getAppInformationMenu = (): MenuItemConstructorOptions[] => {
  const appName = app.getName();

  return [
    {
      label: i18n.t("menu:appmenu_about", { appName }),
      click: () => {
        dialog.showMessageBoxSync({
          type: "info",
          message: appName,
          detail:
            `Version ${app.getVersion()}${isBeta ? "-beta" : ""}` +
            `\n\nCopyright © 2025 BGPWORKS, Inc.`,
        });
      },
    },
    { type: "separator" },
    {
      label: i18n.t("menu:check_for_updates"),
      click: () => {
        updater.checkForUpdates();
        const notification = new Notification({
          title: i18n.t("updater:check-notification"),
        });
        notification.show();
      },
    },
  ];
};

export const getMainMenu = () => {
  const appName = app.getName();
  const appInformationMenu = getAppInformationMenu();

  const appMenu: MenuItemConstructorOptions = {
    label: appName,
    submenu: [
      ...appInformationMenu,
      { type: "separator" },
      { label: i18n.t("menu:appmenu_services"), role: "services" },
      { type: "separator" },
      { label: i18n.t("menu:appmenu_hide", { appName }), role: "hide" },
      { label: i18n.t("menu:appmenu_hide_other"), role: "hideOthers" },
      { label: i18n.t("menu:appmenu_unhide"), role: "unhide" },
      { type: "separator" },
      {
        label: i18n.t("menu:appmenu_quit", { appName }),
        role: "quit",
      },
    ],
    visible: isMac,
  };

  const fileMenu: MenuItemConstructorOptions = {
    label: i18n.t("menu:file"),
    submenu: [
      {
        label: i18n.t("menu:file_new_window"),
        click: () => windowManager.open(),
        accelerator: "CommandOrControl+o",
      },
      { label: i18n.t("menu:file_close"), role: "close", visible: isMac },
    ],
  };

  const editMenu: MenuItemConstructorOptions = {
    label: i18n.t("menu:edit"),
    submenu: getContextMenuTemplate(),
  };

  const viewMenu: MenuItemConstructorOptions = {
    label: i18n.t("menu:view"),
    submenu: [
      {
        label: i18n.t("menu:view_reload"),
        accelerator: "CommandOrControl + r",
        click: (_, focusedWindow) => {
          if (!(focusedWindow instanceof BoxHeroWindow)) return;

          focusedWindow.webviewContents?.reload();
        },
      },
      {
        label: i18n.t("menu:view_go_back"),
        accelerator: isMac ? "cmd+[" : "alt+left",
        click: (_, focusedWindow) => {
          if (!(focusedWindow instanceof BoxHeroWindow)) return;

          focusedWindow.webviewContents?.navigationHistory.goBack();
        },
      },
      {
        label: i18n.t("menu:view_go_forward"),
        accelerator: isMac ? "cmd+]" : "alt+right",
        click: (_, focusedWindow) => {
          if (!(focusedWindow instanceof BoxHeroWindow)) return;

          focusedWindow.webviewContents?.navigationHistory.goForward();
        },
      },
      { type: "separator" },
      {
        label: i18n.t("menu:view_toggle_fullscreen"),
        role: "togglefullscreen",
      },
      { type: "separator" },
      { label: i18n.t("menu:view_minimize"), role: "minimize" },
      { type: "separator" },
      { label: i18n.t("menu:view_zoom_in"), role: "zoomIn" },
      { label: i18n.t("menu:view_zoom_out"), role: "zoomOut" },
    ],
  };

  const devtoolMenu: MenuItemConstructorOptions = {
    label: i18n.t("menu:dev"),
    submenu: [
      {
        label: i18n.t("menu:view_toggle_wrapper_dev_tools"),
        role: "toggleDevTools",
      },
      {
        label: i18n.t("menu:view_toggle_target_dev_tools"),
        click: (_, focusedWindow) => {
          if (!(focusedWindow instanceof BoxHeroWindow)) return;

          focusedWindow.webviewContents?.toggleDevTools();
        },
      },
    ],
    visible: isDev,
  };

  const helpMenu: MenuItemConstructorOptions = {
    label: i18n.t("menu:help"),
    submenu: [
      {
        label: i18n.t("menu:help_support"),
        click: async () => {
          await shell.openExternal(i18n.t("menu:support_url"));
        },
      },
      {
        label: i18n.t("menu:help_blog"),
        click: async () => {
          await shell.openExternal(i18n.t("menu:blog_url"));
        },
      },
    ],
  };

  const mainMenuTemplate: MenuItemConstructorOptions[] = [
    appMenu,
    ...(isWindows ? appInformationMenu : []),
    fileMenu,
    editMenu,
    viewMenu,
    devtoolMenu,
    helpMenu,
    {
      label: i18n.t("menu:appmenu_quit", { appName }),
      role: "quit",
      visible: isWindows,
    },
  ];

  return Menu.buildFromTemplate(mainMenuTemplate);
};
