# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BoxHero Desktop is an Electron app for inventory management. It wraps the BoxHero web app (https://app.boxhero.io) with native features like auto-updates, custom title bar, and system integration.

## Commands

Requires Node.js 24 (`.nvmrc`). The Electron binary is not downloaded by `npm install`; the first `npm run start` downloads it.

```bash
npm install          # Install dependencies
npm run start        # Start development server
npm run package      # Create app bundle (no installer)
npm run make         # Create installer
npm run publish-app  # Publish to GitHub Releases + R2
npm run lint         # Run oxlint
npm run format       # Format with oxfmt
npm run format:check # Check formatting
npx tsc --noEmit     # Type check
```

### Code Signing

- **Skip signing (dev):** Set `DEV_SKIP_SIGN=t` environment variable
- **Beta builds:** Set `DEV_USE_BETA_LANE=t` environment variable
- Copy `.env.example` to `.env` and configure required variables

## Architecture

### Process Model

```
Main Process (src/main.ts)
├── Window management (src/window.ts, src/windowState.ts)
├── Desktop auth and deep links (src/desktopAuth.ts, src/deepLink.ts)
├── Label printer process (src/labelPrinter.ts)
├── Auto-updater (src/updater.ts)
├── App menu (src/menu.ts)
└── Initialization modules (src/initialize/*.ts)

Preload Scripts (sandboxed)
├── src/preload.ts - Exposes electronAPI to the title bar page
├── src/webviewPreload.ts - Exposes labelPrinter to the web app in the webview
└── src/printPreload.ts - Exposes labelPrinter to the print window

Renderer Process (src/renderers/main/)
├── React 19 app with custom title bar
└── styled-components for styling
```

### IPC Communication

`src/preload.ts` exposes `window.electronAPI` (typed in `src/electronAPI.ts`) with these namespaces:

- `navigation` - Browser history (back, forward, reload)
- `window` - Window controls (minimize, maximize, close)
- `loading` - Loading state synchronization
- `app` - Menu, external links, locale

Channel names are declared once in `src/ipcChannels.ts`; both the preload scripts and the main process import them.

Startup work and IPC handlers live in `src/initialize/` modules:

- `initWindowIPC.ts` - Window control handlers
- `initNavigationIPC.ts` - Navigation handlers
- `initAppIPC.ts` - App-level handlers
- `initGoogleAuth.ts` - Google OAuth flow
- `initDesktopAuth.ts` - Protocol registration, single instance lock and the OS events that deliver deep links
- `initMenu.ts` - Application menu setup
- `initUpdater.ts` - Auto-update configuration
- `initLabelPrinter.ts` - Starts the label_printer binary, registers the print handler and opens the print window

### Custom Protocol

The app registers `boxhero://` as a custom protocol for handling desktop authentication callbacks (e.g., `boxhero://auth?code=...&state=...`).

### Window Management

`windowManager` keeps the open windows in the order they were opened. `BoxHeroWindow` is the main window, with:

- Persistent window state (bounds, maximized state)
- Debounced state saving
- Bounds validation for multi-monitor setups

### Localization

Only the main process shows text (menus and dialogs), through i18next:

- Strings: `src/locales/`
- Languages: Korean (ko), English (en), picked from the system locale at startup

## Build Configuration

- **Build tool:** Electron Forge 8.x with Vite plugin
- **Output:** main and preload scripts are built as CommonJS (`.vite/build/*.cjs`)
- **Vite configs:** `vite.main.config.ts`, `vite.preload.config.ts`, `vite.renderer-main.config.ts`
- **Forge config:** `forge.config.ts`

### Platform-Specific

- **macOS:** Developer ID signing + notarization via App Store Connect API
- **Windows:** Azure Trusted Signing (EV certificate alternative)
- **Distribution:** GitHub Releases + Cloudflare R2

## Tech Stack

- Electron 45 (macOS 13+, 64-bit only), React 19, TypeScript 7.1
- Vite 8, styled-components 6.7
- oxlint (type-aware, `.oxlintrc.json`), oxfmt (`.oxfmtrc.json`), Husky + lint-staged
