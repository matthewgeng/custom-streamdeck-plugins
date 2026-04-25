# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run build          # compile src/ → .sdPlugin/bin/plugin.js (minified)
npm run watch          # watch mode — rebuilds and restarts the plugin in Stream Deck on every save

streamdeck link com.matthewgeng.abletontools.sdPlugin   # one-time symlink into Stream Deck's Plugins folder
streamdeck restart com.matthewgeng.abletontools          # manually restart the plugin without rebuilding
```

Logs: `~/Library/Logs/ElgatoStreamDeck/com.matthewgeng.abletontools.log`

## Architecture

The plugin is a single Node.js process (`src/plugin.ts`) that connects to the Stream Deck app over a local WebSocket. All actions share the same process — `plugin.ts` registers each action class and calls `streamDeck.connect()` to start the session.

**Action pattern (`SingletonAction`):** Each action is one class instance that handles all button copies of that UUID. Events (`onKeyDown`, `onWillAppear`, etc.) pass `ev.action` to address the specific button that fired. State is tracked as class-level properties (since one instance = one logical state).

**Two-layer structure:**
- `src/actions/` — action classes, each decorated with `@action({ UUID })`. Handle SDK events and call utilities.
- `src/utils/system.ts` — macOS system utilities (`focusApplication`, `getInstalledApplications`). All AppleScript is run here via `execFile("osascript", ["-e", ...])` with each line as a separate `-e` argument to avoid shell quoting issues.

**Property Inspector communication:** When an action needs dynamic data in its settings panel, the PI (plain HTML in `.sdPlugin/ui/`) connects via raw WebSocket using `connectElgatoStreamDeckSocket`. The PI sends `sendToPlugin` to request data; the plugin responds via `streamDeck.ui.sendToPropertyInspector()`. See `focus-app.ts` + `ui/focus-app.html` for the full pattern. `sdpi-components.js` is only appropriate for simple static inputs — use the raw WebSocket approach for anything that needs data from the plugin backend.

**Build:** rolldown bundles everything into a single `bin/plugin.js`. The `emit-module-package-file` plugin emits a `bin/package.json` with `{ "type": "module" }` so Stream Deck runs it as ESM. Legacy decorators are enabled in the rolldown transform config — this is required by `@elgato/streamdeck`.

**Manifest ↔ code contract:** Every action UUID in `manifest.json` must exactly match the `@action({ UUID })` decorator in TypeScript, and every action class must be registered in `plugin.ts`. State images in the manifest are indexed (0, 1, …) and switched via `ev.action.setState(index)`.

## Adding a new action

1. Create `src/actions/my-action.ts` — extend `SingletonAction`, decorate with `@action({ UUID: "com.matthewgeng.abletontools.my-action" })`
2. Register it in `src/plugin.ts`
3. Add the action entry to `manifest.json` (icon paths, states, optional `PropertyInspectorPath`)
4. Add SVG icons to `.sdPlugin/imgs/actions/my-action/` — `viewBox="0 0 144 144"`, Stream Deck scales automatically
5. If it needs a settings panel, add `.sdPlugin/ui/my-action.html` using the raw WebSocket pattern from `focus-app.html`

## PI WebSocket context gotcha

`connectElgatoStreamDeckSocket(port, pluginUUID, registerEvent, info, actionInfo)` — `pluginUUID` is the PI's own session ID and must be used as `context` for **every** message the PI sends: `sendToPlugin`, `setSettings`, `getSettings`, etc. `actionInfo.context` is the action instance UUID exposed to the plugin side only; using it as `context` in PI messages causes `"wrong context"` warnings and the messages are silently dropped.

## Developer mode

Run `streamdeck dev` once to enable developer mode. Without it, `streamdeck://plugins/restart` is silently blocked, meaning `streamdeck restart` and the `npm run watch` hot-reload both fail after the first load.

## macOS considerations

- `focusApplication` uses `tell application X to activate` (app name, not process name) — this will launch the app if not running
- `toggleAbletonRecord` uses process name `"Live"` (consistent across all Ableton versions) and key code `101` (F9)
- AppleScript via System Events requires Accessibility permission granted to Stream Deck in System Settings → Privacy & Security → Accessibility
