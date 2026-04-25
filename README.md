# Stream Deck Custom Tools

Custom Stream Deck plugins built with the [Elgato Stream Deck SDK](https://docs.elgato.com/streamdeck/sdk/introduction/getting-started/) (TypeScript, SDKVersion 3).

---

## Plugins

### Ableton Record Toggle (`com.matthewgeng.abletontools`)

A single button that focuses Ableton Live and toggles global recording (F9).

| State | Appearance |
|---|---|
| Not recording | Grey circle |
| Recording | Red circle |

If Ableton is not open when the button is pressed, the key flashes an X alert.

**Required: Accessibility permission**

The plugin uses AppleScript + System Events to send keystrokes to Ableton. macOS requires Accessibility access to do this.

> System Settings → Privacy & Security → Accessibility → add **Stream Deck**

---

## Prerequisites

- **Node.js** ≥ 20.5.1 (build tooling only — Stream Deck bundles its own Node.js runtime)
- **Stream Deck app** ≥ 6.9
- **macOS** ≥ 12

Install the Elgato CLI once globally:

```bash
npm install -g @elgato/cli@latest
```

---

## Development

### Install dependencies

```bash
npm install
```

### Build once

```bash
npm run build
```

Output lands in `com.matthewgeng.abletontools.sdPlugin/bin/plugin.js`.

### Watch mode (hot reload)

```bash
npm run watch
```

Rebuilds on every file save and automatically restarts the plugin inside Stream Deck.

### Link to Stream Deck

This only needs to be done once. It creates a symlink from Stream Deck's Plugins folder to the `.sdPlugin` directory in this repo.

```bash
streamdeck link com.matthewgeng.abletontools.sdPlugin
```

Verify:

```bash
ls ~/Library/Application\ Support/com.elgato.StreamDeck/Plugins/
```

### Manually restart the plugin

```bash
streamdeck restart com.matthewgeng.abletontools
```

---

## Project structure

```
stream_deck_plugins/
├── com.matthewgeng.abletontools.sdPlugin/   # plugin bundle (symlinked into Stream Deck)
│   ├── bin/                                 # compiled JS output (git-ignored)
│   ├── imgs/
│   │   ├── plugin/                          # plugin-level icons (category, marketplace)
│   │   └── actions/record/                  # per-action icons and key state images
│   └── manifest.json                        # plugin metadata
├── src/
│   ├── plugin.ts                            # entry point — registers actions and connects
│   └── actions/
│       └── ableton-record.ts                # Record Toggle action logic
├── rolldown.config.ts                       # bundler config
├── tsconfig.json
└── package.json
```

---

## Creating a new action

### 1. Add the action class

Create `src/actions/my-action.ts`:

```typescript
import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";

@action({ UUID: "com.matthewgeng.abletontools.my-action" })
export class MyAction extends SingletonAction {
    override async onWillAppear(ev: WillAppearEvent): Promise<void> {
        // Called when the button becomes visible on the deck.
        await ev.action.setTitle("Hello");
    }

    override async onKeyDown(ev: KeyDownEvent): Promise<void> {
        // Called when the user presses the button.
        await ev.action.setTitle("Pressed!");
    }
}
```

Key events available to override:

| Method | When it fires |
|---|---|
| `onWillAppear` | Button becomes visible (page switch, app start) |
| `onWillDisappear` | Button leaves the visible page |
| `onKeyDown` | Button pressed down |
| `onKeyUp` | Button released |
| `onTitleParametersDidChange` | User edits the title in Stream Deck app |

### 2. Register the action in `src/plugin.ts`

```typescript
import streamDeck from "@elgato/streamdeck";
import { AbletonRecord } from "./actions/ableton-record";
import { MyAction } from "./actions/my-action";       // add this

streamDeck.logger.setLevel("trace");
streamDeck.actions.registerAction(new AbletonRecord());
streamDeck.actions.registerAction(new MyAction());    // add this
streamDeck.connect();
```

### 3. Add the action to `manifest.json`

Inside the `"Actions"` array:

```json
{
    "Name": "My Action",
    "UUID": "com.matthewgeng.abletontools.my-action",
    "Icon": "imgs/actions/my-action/icon",
    "Tooltip": "Does something useful.",
    "Controllers": ["Keypad"],
    "States": [
        { "Image": "imgs/actions/my-action/key" }
    ]
}
```

For a **toggle** with two visual states, add a second entry to `States` and call `ev.action.setState(0)` / `ev.action.setState(1)` in code.

### 4. Add icons

Place SVG files at the paths referenced in the manifest. Minimum set:

```
imgs/actions/my-action/icon.svg    # shown in the action list sidebar
imgs/actions/my-action/key.svg     # shown on the key
```

SVGs use `viewBox="0 0 144 144"`. Stream Deck scales them automatically.

### 5. Build and test

```bash
npm run build
streamdeck restart com.matthewgeng.abletontools
```

Or use `npm run watch` to have this happen automatically on save.

---

## Creating a completely new plugin

If you want a separate plugin (different UUID, separate category):

```bash
streamdeck create
```

This launches an interactive wizard that scaffolds a new project with a fresh UUID, manifest, and example action. Follow the same development workflow above once it's created.

---

## Useful SDK APIs

```typescript
// Visual feedback
await ev.action.setState(index);           // switch to a pre-defined state image
await ev.action.setTitle("text");          // set the button label
await ev.action.setImage(base64OrUrl);     // set a custom image dynamically
await ev.action.showAlert();               // flash an X (error)
await ev.action.showOk();                  // flash a checkmark (success)

// Settings (persisted per button instance)
await ev.action.setSettings({ key: value });
const settings = await ev.action.getSettings();

// Logging (output visible in Stream Deck's plugin logs)
import streamDeck from "@elgato/streamdeck";
streamDeck.logger.info("message");
streamDeck.logger.error("something went wrong");
```

Logs are written to:

```
~/Library/Logs/ElgatoStreamDeck/com.matthewgeng.abletontools.log
```
