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
npm run lint         # Run ESLint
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
├── Auto-updater (src/updater.ts)
├── App menu (src/menu.ts)
└── Initialization modules (src/initialize/*.ts)

Preload Scripts (sandboxed)
├── src/preload.ts - Exposes electronAPI to the title bar page
├── src/webviewPreload.ts - Exposes labelPrinter to the web app in the webview
└── src/printPreload.ts - Exposes labelPrinter to the print window

Renderer Process (src/renderers/main/)
├── React 19 app with custom title bar
├── styled-components for styling
└── i18next for localization
```

### IPC Communication

The preload script exposes `window.electronAPI` with these namespaces:

- `navigation` - Browser history (back, forward, reload)
- `window` - Window controls (minimize, maximize, close)
- `loading` - Loading state synchronization
- `app` - Menu, external links, locale

IPC handlers are registered in `src/initialize/` modules:

- `initWindowIPC.ts` - Window control handlers
- `initNavigationIPC.ts` - Navigation handlers
- `initAppIPC.ts` - App-level handlers
- `initGoogleAuth.ts` - Google OAuth flow
- `initDesktopAuth.ts` - Desktop auth via custom protocol
- `initLocale.ts` - System locale detection
- `initMenu.ts` - Application menu setup
- `initUpdater.ts` - Auto-update configuration
- `initLabelPrinter.ts` - Starts the label_printer binary and registers the print handler

### Custom Protocol

The app registers `boxhero://` as a custom protocol for handling desktop authentication callbacks (e.g., `boxhero://auth?code=...&state=...`).

### Window Management

`WindowManager` class tracks open windows by type. `BoxHeroWindow` is the main window implementation with:

- Persistent window state (bounds, maximized state)
- Debounced state saving
- Bounds validation for multi-monitor setups

### Localization

Dual i18next setup - separate instances for main process and renderer:

- Main: `src/locales/`
- Renderer: `src/renderers/locales/`
- Languages: Korean (ko), English (en)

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

- Electron 45 (macOS 13+, 64-bit only), React 19, TypeScript 6.0
- Vite 8, styled-components 6.7
- ESLint 10 (flat config), Prettier, Husky + lint-staged
