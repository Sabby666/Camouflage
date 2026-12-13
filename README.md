# Camouflage

**Camouflage** is a Chrome Extension (Manifest V3) providing clean reading, focus, and productivity utilities for everyday browsing, paired with multi-provider AI assistance and customizable on-page tools.

---

## Overview & Purpose

Camouflage combines a lightweight, distraction-free popup interface with configurable page-level utilities and AI-powered assistance. All settings and API keys are stored locally in `chrome.storage.local` with no external backend required.

---

## Features

### 1. Multi-Provider AI Setup (`AI Setup` Tab)
- **Supported Providers:** Google Gemini, OpenAI (ChatGPT), Anthropic Claude, DeepSeek, and Custom OpenAI-compatible endpoints.
- **Automatic Model Discovery:** Automatically fetches available models from the selected provider using your local API key, with a manual model entry fallback.
- **Prompt & Output Controls:** Optional custom system prompt, auto-translation for non-English questions, and confidence score display.
- **Connection Verification:** Built-in **Test Connection** action to validate API credentials before saving.

### 2. Configurable Page Utilities (`Bypasses` Tab)
Granular per-feature toggles persisted locally:
- **Tab Switch Bypass**
- **Anti-Debugger Shield**
- **Screen Share Spoof**
- **Enable Paste Everywhere**
- **Enable Right Click**
- **Enable Text Selection**
- **Smart Code Copy (All Frames)**
- **Auto-Save MCQ History**

### 3. Tools & On-Page HUD (`Tools` Tab)
- **Result Toast Display:** Customize Light/Dark theme, screen position (`Bottom Center`, `Bottom Right`, `Top Right`), auto-hide duration (`5s`, `8s`, `15s`, or `Stay Open`), inline explanation toggle, and live toast preview.
- **Exam Countdown HUD:** Launch or stop a configurable on-page countdown timer (1–300 minutes).
- **MCQ History:** View the last 20 recorded question/answer entries or clear saved history.

---

## Keyboard Shortcuts

| Action | Windows / Linux | macOS |
| :--- | :--- | :--- |
| Auto Solve with AI | `Ctrl+Shift+A` | `MacCtrl+Shift+A` |
| Solve MCQs with AI | `Alt+Shift+Q` | `Alt+Shift+Q` |
| Quick AI Search | `Alt+Shift+S` | `Alt+Shift+S` |
| Paste when blocked | `Alt+Shift+V` | `Alt+Shift+V` |

---

## Technology Stack

- **Platform:** Chrome Extensions Manifest V3
- **Core:** Vanilla JavaScript (ES6+), HTML5, CSS3
- **Libraries:** `showdown.min.js` (bundled Markdown rendering)
- **Build System:** None required (runs directly as an unpacked extension)

---

## Project Structure

```text
Camouflage/
├── manifest.json          # Extension manifest (MV3)
├── worker.js              # Background service worker & AI provider routing
├── popup.html             # Extension popup UI
├── popup.js               # Popup logic, settings & model loading
├── contentScript.js       # Main content script
├── devtools.js            # DevTools integration script
├── metadata.json          # Network/IP metadata configuration
├── data/
│   ├── inject/            # Page & frame injection modules
│   └── lib/               # Bundled third-party libraries (showdown.min.js)
├── images/                # Extension icons and assets
├── LICENSE                # MIT License
└── README.md
```

---

## Installation & Browser Setup

1. Clone the repository:
   ```bash
   git clone git@github.com:Sabby666/Camouflage.git
   ```
2. Open Chrome (or a Chromium-based browser) and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `Camouflage` directory.
5. Click the **Camouflage** icon in the browser toolbar to configure your AI provider, API key, and utility preferences.

> **Security Note:** API keys entered in the popup are stored locally in `chrome.storage.local` on your browser and are never committed to this repository.

---

## Roadmap

- Expanded per-site utility profiles and rule presets
- Improved keyboard shortcut customization and accessibility
- Additional AI provider presets and response formatting options
- Automated manifest and lint validation checks

---

## License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for full details and applicable copyright notices.
