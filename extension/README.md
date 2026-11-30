# YamliMobile — Per-Tab Arabic Typing Browser Extension (Manifest V3)

Turn any `<input>`, `<textarea>`, or `contenteditable` field on any website into smart phonetic Arabic typing with a **single ON/OFF button per individual tab**.

## Features
- **Per-Tab Isolation:** Turning ON in Tab 1 leaves Tab 2, Tab 3, etc. untouched (`OFF`). State is stored per `tabId` in `chrome.storage.session` and cleaned up automatically when the tab closes.
- **One-Click ON/OFF Button:** Click the extension toolbar icon (or press `Alt+Y`) to toggle the active tab between **ON** (green badge) and **OFF**.
- **Works Across Modern Web Apps:** Supports `<input type="text|search">`, `<textarea>`, `contenteditable` editors (Gmail, WhatsApp Web, X/Twitter, Notion, government portals), and open Shadow DOM fields.
- **Live Yamli Engine + Instant Offline Fallback:** Fetches live Arabic rankings via the MV3 background service worker (`api.yamli.com`) with an instant built-in Franco-Arabic fallback engine.

## Install in Chrome / Edge / Brave
1. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
2. Enable **Developer mode** (top-right switch).
3. Click **Load unpacked** and select this `extension/` folder.
4. Pin **YamliMobile** to your browser toolbar. Click it once on any tab to turn **ON**, type Latin/Franco (`marhaban`, `3arabi`, `7abibi`), and press **Space** to convert.
