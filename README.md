# Chameleon

Chameleon is an independently maintained Chrome Extension (Manifest V3) providing multi-provider AI assistance, customizable page/browser utilities, and productivity tools.

> **Attribution & Origin:** Chameleon is an independently developed and maintained derivative of the open-source [NeoBypass](https://github.com/souvik082003/neobypass) project, licensed under the [MIT License](LICENSE). Chameleon features a redesigned popup UI (labeled **Camouflage** in the extension manifest/UI), updated multi-provider AI integration, and ongoing independent enhancements.

---

## Features

### 1. Multi-Provider AI Integration (`AI Setup` Tab)
- **Supported Providers:** Google Gemini, OpenAI (ChatGPT), Anthropic Claude, DeepSeek, and Custom OpenAI-compatible endpoints.
- **Automatic Model Loading:** Fetches available models from the selected provider using your locally stored API key, with manual model entry fallback.
- **Customization:** Optional custom system prompt, auto-translation for non-English questions, and confidence score display.
- **Connection Testing:** Built-in **Test Connection** button to verify API credentials before saving.

### 2. Configurable Browser & Page Utilities (`Bypasses` Tab)
Individual toggles persisted in `chrome.storage.local`:
- **Tab Switch Bypass**
- **Anti-Debugger Shield**
- **Screen Share Spoof**
- **Enable Paste Everywhere**
- **Enable Right Click**
- **Enable Text Selection**
- **Smart Code Copy (All Frames)**
- **Auto-Save MCQ History**

### 3. Tools & HUD (`Tools` Tab)
- **Result Toast Display:** Configure Light/Dark theme, screen position (`Bottom Center`, `Bottom Right`, `Top Right`), auto-hide duration (`5s`, `8s`, `15s`, or `Stay Open`), inline explanation toggle, and live preview.
- **Exam Countdown HUD:** Launch or stop an on-page countdown timer with configurable duration (1–300 minutes).
- **MCQ History:** View the last 20 recorded question/answer entries or clear history.

### 4. Keyboard Shortcuts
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
- **Build System:** None required (pure unpacked extension)

---

## Project Structure

```text
Chameleon/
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

## Installation & Development Setup

1. Clone this repository:
   ```bash
   git clone git@github.com:Sabby666/Chameleon.git
   ```
2. Open Chrome (or a Chromium-based browser) and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `Chameleon` directory.
5. Click the extension icon in the toolbar to configure your AI provider, API key, and preferences.

> **Note on API Keys:** API keys entered in the popup are stored locally in `chrome.storage.local` on your browser and are never committed to this repository.

---

## Future Development Workflow

1. Edit extension files locally.
2. Reload the unpacked extension in `chrome://extensions/` and test your changes.
3. Review `git status` and `git diff` to ensure no secrets or temporary files are included.
4. Stage, commit, and push to `origin/main`.

---

## License & Attribution

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for the full text.

- Original upstream work: `Copyright (c) 2026 souvik samanta` (NeoBypass, MIT License).
- Independent modifications and ongoing maintenance: Shubham Bholwankar.
