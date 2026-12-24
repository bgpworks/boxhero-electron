import React from "react";
import { createRoot } from "react-dom/client";

import { APP_URL } from "../../constants";
import App from "./app";
import GlobalStyle from "./styles/global";

const webview = document.getElementById("main-view") as Electron.WebviewTag;
webview.src = APP_URL;

const domNode = document.querySelector("#app")!;
const root = createRoot(domNode);

root.render(
  <React.StrictMode>
    <GlobalStyle />
    <App />
  </React.StrictMode>
);
