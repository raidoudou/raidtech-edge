# Prototype: the Xeneon as a remote control for Photoshop

Throwaway code that answers the questions of [`photoshop.md`](../photoshop.md#first-prototype). Nothing is drawn on the
Xeneon: the user paints in Photoshop, the page only changes settings and measures how long that takes. It is not an Edge
and does not touch the hub.

## Run it

Photoshop open with a document, then from the root of the repository:

```powershell
node docs/concepts/photoshop-prototype/server.mjs --screen
```

The page covers the Xeneon in the same kind of window as the hub's, which never takes the focus. **Fermer** closes it and
the hub is back. Without `--screen`, open <http://localhost:47835> in a browser (which does take the focus).

The page has two connections, side by side:

| Button | How | Install |
| --- | --- | --- |
| **Par le plugin** | UXP plugin in `plugin/`, WebSocket to `ws://localhost:47835/plugin` | Yes, see below |
| **Sans plugin** | `com.ps1`: the PC drives Photoshop through COM and ExtendScript. Joins a Photoshop already open, never starts one | None |

Every change, its timing and the answers to the four hand tests are written to `results/` (not in git).

## Installing the plugin

Adobe's two ways need the Creative Cloud app: its UXP Developer Tool (Add Plugin, pick `plugin/manifest.json`, Load), or a
`.ccx` package made with that tool. Photoshop 26.9 or newer.

Without Creative Cloud, by hand and not documented by Adobe, Photoshop closed:

```powershell
powershell -ExecutionPolicy Bypass -File docs/concepts/photoshop-prototype/install-plugin.ps1
```

It copies the plugin to `C:\Program Files\Common Files\Adobe\UXP\Plugins\External`, so Windows asks for administrator
rights; `-Remove` takes it away. Photoshop may also need **Preferences > Plugins > Enable Developer Mode**.
**Not tried yet**: it comes from [another developer's report](https://github.com/Immersive-Media-Technologies/photoshop-mcp-imt/issues/1)
on Photoshop 28.1. That report says the user's own folder (`%APPDATA%\Adobe\UXP`, with an entry in `PS.json`) does not
work on Windows, and it is so in 27.8 too: Photoshop reads the entry, then logs "failed to create/initialize plugin".

Photoshop writes what it did with each plugin to `%APPDATA%\Adobe\Adobe Photoshop 2026\Logs\UXPLogs_*.log` (`upic::` lines).
## Checks

| Command | What it proves | What it does not |
| --- | --- | --- |
| `node check-link.mjs` | Server and real `main.js` against a made-up Photoshop: reconnection, latest value wins, foreign origins refused, frozen Photoshop noticed | Anything about the real Photoshop |
| `node check-photoshop.mjs "<Photoshop.exe>"` | The plugin's own `commands.js` in the real Photoshop, run as a UXP script. Uses its own document and puts brush and color back, but leaves the Brush tool selected | The plugin's socket, its events, `executeAsModal` from a plugin |

## Measured on 24 December 2026

Photoshop 27.8.0 (UXP 9.3.0), Windows 11, a 1600 × 1000 document, Photoshop in the background, nobody painting.

| Change | UXP, inside Photoshop | COM, whole call |
| --- | --- | --- |
| Brush size | 11 to 13 ms | 264 ms |
| Hardness, opacity, flow | about 10 ms | not timed in series |
| Color | 3 ms | 226 ms |
| Layer opacity | 3 to 9 ms | 272 ms |
| Nothing at all | | 125 ms |

Medians of 20 (UXP, `check-photoshop.mjs`) and 30 (COM, a one-off script not kept) changes. The two columns do not measure quite the same thing: the UXP one leaves out the
socket and `executeAsModal`, still to be measured with the plugin. From the page, COM takes 270 to 390 ms per change,
reading the state back included.

Also seen:

- Brush options are written back whole, and hardness keeps its value when the size changes.
- A brush change adds nothing to the history. **Each layer opacity change adds a state**: 20 changes, 20 states.
- COM lists 28 brushes by name. The page and the calls never took the focus.
- One crash of Photoshop shortly after a check, in `amd_comgr_3.dll` (AMD graphics driver). Four more runs of the same
  check went through, so the cause is unknown. Watch for it.

## Left to test by hand

With a pen, Photoshop in front:

1. Change the size between two strokes.
2. Change it **during** a stroke: is the stroke cut?
3. Hold the pen above the tablet and touch the Xeneon: does it answer?
4. Open a dialog (Curves), touch a slider, close the dialog: does it start again?

Then with the plugin: the same four, a restart of the PC, and Photoshop started before and after the server.
