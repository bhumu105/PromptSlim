# PromptSlim

Chrome extension that compresses your prompts on Claude.ai — saves tokens, reduces cost, and tracks your savings over time.

All processing happens locally in your browser. No data ever leaves your machine.

---

## What It Does

PromptSlim watches what you type in the Claude.ai textarea and applies four compression layers to strip unnecessary words without changing meaning:

| Layer | What It Strips | Example |
|-------|---------------|---------|
| Filler Openers | Verbose introductions | "I was wondering if you could help me" → removed |
| Politeness Padding | Unnecessary courtesy | "please", "kindly", "thank you" → removed |
| Verbose Intent Signals | Indirect questions → direct commands | "Can you help me write X" → "Write X" |
| Empty Qualifiers | Implied adjectives | "detailed", "comprehensive", "very" → removed |

Layers 1-3 typically cut 15-40% on casual prompts.

---

## Features

- **Live token counter** — small pill below the textarea, updates on every keystroke. Grey by default, amber at 200+ tokens, red at 500+.
- **Suggestion bar** — appears when compression saves more than 10 tokens. Shows exact token and dollar savings.
- **Diff modal** — click "View suggestion" to see removed text in red strikethrough. Accept with Enter, dismiss with Escape.
- **Popup stats** — click the extension icon to see prompts sent, tokens saved, and money saved (today + all time).

---

## Install

1. Clone or download this repo
2. Open `chrome://extensions` in Chrome
3. Toggle **Developer Mode** on (top right)
4. Click **Load Unpacked** → select the `promptslim` folder
5. Go to [claude.ai](https://claude.ai) and start typing

---

## File Structure

```
promptslim/
├── manifest.json          Manifest V3, scoped to claude.ai only
├── popup.html             Extension popup with stats
├── src/
│   ├── compressor.js      Compression engine (Layers 1-4)
│   ├── tokenizer.js       Token estimation (~4 chars/token) + cost calc
│   ├── stats.js           Read/write to chrome.storage.local
│   ├── ui.js              Token pill, suggestion bar, diff modal
│   ├── content.js         DOM observer, input listener, send interception
│   └── background.js      Service worker, storage init, message handlers
├── popup/
│   ├── popup.js           Fetches stats from background, populates UI
│   └── popup.css          Dark theme styling
└── icons/
```

---

## Privacy

- All data stored in `chrome.storage.local` — never leaves your browser
- Prompts are never read, stored, or transmitted
- Only token counts are saved
- No analytics, no telemetry, no account required

**Permissions used:**
- `storage` — save stats locally
- `activeTab` — detect current domain
- `scripting` — inject content script into claude.ai

---

## Pricing Model (V1)

Token savings are calculated using Claude Sonnet 4.5 input pricing:

```
$3.00 per 1M input tokens
```

Dollar savings displayed in the UI use this rate. The tokenizer uses a ~4 characters per token approximation, labeled as `~tokens` throughout.

---

## Screenshots

<!-- Add screenshots here -->
<!-- ![Token Counter](screenshots/token-counter.png) -->
<!-- ![Suggestion Bar](screenshots/suggestion-bar.png) -->
<!-- ![Diff Modal](screenshots/diff-modal.png) -->
<!-- ![Popup Stats](screenshots/popup-stats.png) -->

---

## Roadmap (V2)

- Settings page — toggle compression layers, override pricing
- Multi-site support — ChatGPT, Gemini, Perplexity
- Full dashboard with daily savings charts
- Custom compression rules (regex patterns)
- VS Code extension companion
- Export stats as CSV

---

## License

MIT
