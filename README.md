# ElectronKioskBrowser

A simple full-screen kiosk browser built with Electron. It opens Google as its home page and lets visitors navigate to websites or search directly from the address bar.

## Requirements

- Node.js 20 or newer
- npm

## Run locally

```sh
npm install
npm start
```

The app starts in full-screen kiosk mode. To use a regular resizable window during development:

```sh
KIOSK_MODE=false npm start
```

On Windows PowerShell, use `$env:KIOSK_MODE = "false"; npm start`.

## Controls

- Address bar: enter a website (for example, `example.com`) or search terms.
- Back, forward, reload, and home buttons are in the toolbar.
- `Ctrl+Shift+Q` exits the app; `Ctrl+R` or `F5` reloads; `Alt+Left` and `Alt+Right` navigate history.
- Kiosk mode can also be exited with the operating system's standard application-switching controls.

## Build installers

```sh
npm run dist         # Build for the current platform
npm run dist:linux   # AppImage and deb
npm run dist:win     # NSIS installer
npm run dist:mac     # DMG
```

Builds are written to `release/`.

## Security notes

The browser chrome uses a context-isolated, sandboxed preload bridge and does not expose Node.js to the interface. Website content runs in a separate sandboxed `WebContentsView`; pop-up windows are denied, non-HTTP(S) navigation is rejected, and browser permission requests are denied by default. This is a lightweight kiosk starter, not a managed-browser policy solution: lock down the operating-system account and device for production deployments.
