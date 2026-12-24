import i18n from "i18next";

import auth_en from "./en/auth.json";
import labelPrinter_en from "./en/labelPrinter.json";
import menu_en from "./en/menu.json";
import updater_en from "./en/updater.json";
import window_en from "./en/window.json";
import auth_ko from "./ko/auth.json";
import labelPrinter_ko from "./ko/labelPrinter.json";
import menu_ko from "./ko/menu.json";
import updater_ko from "./ko/updater.json";
import window_ko from "./ko/window.json";

export const initI18n = (locale: string) =>
  i18n.init({
    lng: locale,
    fallbackLng: "en",
    supportedLngs: ["en", "ko"],
    resources: {
      en: {
        auth: auth_en,
        labelPrinter: labelPrinter_en,
        menu: menu_en,
        updater: updater_en,
        window: window_en,
      },
      ko: {
        auth: auth_ko,
        labelPrinter: labelPrinter_ko,
        menu: menu_ko,
        updater: updater_ko,
        window: window_ko,
      },
    },
  });

export default i18n;
