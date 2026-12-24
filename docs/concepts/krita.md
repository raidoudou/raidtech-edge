# Krita Edge: concept

A touch companion for [Krita](https://krita.org) on the Xeneon: brushes, sliders, colors, layers and undo under the hand
that does not hold the pen. This is a concept, nothing is built. "Krita Edge" is a working name.

**The Xeneon is never a drawing surface.** The pen stays on its tablet and draws in Krita, on the main screen; the finger
only changes settings on the Xeneon.

Mockup of the main view: [`krita-main-view.html`](krita-main-view.html), 2560 × 720, made-up content. Open it in a browser.

**How this was checked** (2026-12-24): Krita's manual, its release posts, and its source at tag `v6.0.5`, which also
builds 5.3.5. The contents of the Windows builds were read from the index of the official 5.3.5 and 6.0.5 zip files.
Krita was **not** run. The finger and pen were tested together, with simulated input and with a real tablet
([results](#will-windows-accept-the-finger-while-the-pen-is-in-use)). In the tables:

- **Yes**: the function or action exists in the source. It has still not been run.
- **To test**: it should work, but something in the way is unproven.
- **No**: Krita's API does not offer it.

## In short

- **Feasible.** Krita's official Python API reads and sets almost everything a painter changes while painting, and the
  Python shipped with Krita can talk to the hub without installing anything else.
- **Krita 5.3.3 or newer.** That release
  [added the tool, brush and color change signals](https://krita.org/en/posts/2026/krita-5.3.3-released/).
- **Finger and pen work together, with a real limit.** Tested with a Wacom Intuos Pro L: Windows ignores the finger in a wide
  zone below the pen, on the side of the hand chosen in Windows. It reaches the Xeneon when the pen is in the lower part of
  the main screen. The layout has to keep the vital controls out of it.
- **Main risk now: the plugin.** It runs inside Krita, so a fault there can cost someone their drawing.
- **Not alone.** Logitech and Stream Deck already have Krita plugins. A large screen with pictures is the
  difference; "it can control Krita" is not.

## Who it is for

Someone who paints or draws in Krita on this PC with a pen tablet, screenless or with a screen, and has a Xeneon within
reach of the other hand. Mouse users benefit too, less so: their pointer hand is already free to reach the dockers.

| Compared with | What the Edge does better | What it does worse |
| --- | --- | --- |
| Keyboard shortcuts | Shows the current state (size, color, layer), sets an exact value in one gesture, nothing to memorize | Slower than a learned key, and you have to look. The keyboard remains best for hold-to-use keys |
| Stream Deck, Logitech | Continuous sliders, big brush pictures, a whole palette and the layer list at once | No physical relief: a key can be found without looking |
| Krita's dockers | Frees canvas space, targets sized for a finger, the pen stays on the drawing | Fewer options: advanced settings stay in Krita |
| Krita's own pop-up palette | Stays visible, does not cover the canvas, also has layers | Further away from the pen |

The competition, as of today:

- [Logi Plugin for Krita](https://borne2code.github.io/LogiPluginForKrita/index.html) (Loupedeck, MX Creative) controls
  Krita directly through its own Python extension. It proves the approach. It also documents its limits: a fixed port
  (1247) and rare cases where Krita freezes because of its sockets.
- [Krita Profiles](https://marketplace.elgato.com/product/krita-profiles-43ad2c88-f4c0-4149-ba69-d38d8d4c26a0) for Stream
  Deck is 67 shortcut icons. The same page lists "Krita Complete", which advertises live keys for colors, palettes,
  layers and brush presets.
- [Shortcut Composer](https://github.com/wojtryb/Shortcut-Composer) adds pie menus on the canvas, inside Krita.

## Possible features

Sources, all at `v6.0.5`: [View][view], [Canvas][canvas], [Document][document], [Node][node] ([code][nodecpp]),
[Krita][kritah], [Window][window], [Palette][palette], and the action names in [krita.action][actions] and
[kritamenu.action][menu]. An action is run with `Krita.instance().action("<id>").trigger()`.

### Brushes

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Presets with their pictures | High: recognized at a glance | **Yes.** `Krita.resources("preset")` gives name, file and picture (`Resource.image()`); `View.setCurrentBrushPreset()` selects one. The call builds the whole list, so it is done once and cached | v1 |
| Own page of favorites, picked on the Edge | High | **Yes.** Kept by the Edge | v1 |
| Show the preset in use | High | **Yes.** `currentBrushPreset()` and the signal `currentBrushPresetChanged` | v1 |
| Krita's tags as groups | Medium: large collections are sorted with them | **To test.** No tag function in the API. Krita keeps them in [`resourcecache.sqlite`][tags], readable with the bundled `sqlite3`; that is an internal format which may change | Later |
| Size, opacity, flow | High: the most frequent adjustment | **Yes.** `setBrushSize` (pixels), `setPaintingOpacity`, `setPaintingFlow` (0 to 1). No change signal: polled | v1 |
| Remembered sizes (3 or 4 dots under the slider) | Medium | **Yes.** Same functions | Later |
| Eraser on/off | High | **Yes.** `setEraserMode`, new in the 5.3 line | v1 |
| Preserve alpha, pen pressure off | Medium | **Yes.** `setGlobalAlphaLock`, `setDisablePressure` | Later |
| Brush blending mode | Medium | **Yes.** `setCurrentBlendingMode` | Later |
| Brush rotation, pattern size | Low | **Yes.** `setBrushRotation`, `setPatternSize` | Later |
| Editing the brush engine | Low on a touchscreen | Partial: a preset's raw XML (`Preset.toXML`), no per-setting functions | Dropped |

### Colors

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Foreground and background, swap | High | **Yes.** `foregroundColor()`, `setForeGroundColor()`, action `toggle_fg_bg`, signals for both colors | v1 |
| Krita's palettes as swatches | High | **Yes.** `resources("palette")`, then `Palette.entryByIndexFromGroup()`. Shown with `ManagedColor.colorForCanvas()`; the original color is what gets applied, so nothing is lost in conversion | v1 |
| Recent colors | High | **Yes, our own list.** Krita's history is not in the API; the plugin notes each new foreground color from its signal | v1 |
| Lighter, darker, more or less saturated | Medium | **Yes.** `make_brush_color_lighter`, `_darker`, `_saturated`, `_desaturated` | Later |
| Color wheel | Medium: the pen is more precise than a finger | **Yes.** Drawn by the Edge, `ManagedColor.fromQColor()`. Wide-gamut and CMYK documents need care | Later |
| Adding a color to a palette | Low | **Yes.** `Palette.addEntry()`, `save()`: it changes the user's files | Later |

Colors on the Xeneon are only a guide: the two screens are not calibrated alike.

### Layers

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| List with names, groups, the active layer | High | **Yes.** `Document.rootNode()`, `Node.childNodes()`, `activeNode()`, `setActiveNode()`, `uniqueId()`. No layer signal: polled | v1 |
| Hide, lock | High | Through actions. `Node.setVisible()` and `setLocked()` write [without an undo step][nodecpp]. The actions `toggle_layer_visibility` and `toggle_layer_lock` [record one][nodemanager], but act on the selected layers. So: select the layer, run the action, select the previous layer again. **To test**: that this feels instant | v1 |
| New paint layer, duplicate | High | **Yes.** `add_new_paint_layer`, `duplicatelayer` | v1 |
| Merge down, move up/down, delete | Medium | **Yes.** `merge_layer`, `move_layer_up`, `move_layer_down`, `remove_layer`. Delete is hold-to-confirm | Later |
| Thumbnails | Medium | **To test.** `Node.thumbnail()`. Cost on large files unknown | Later, v1 if cheap |
| Opacity and blending mode of the layer | Medium | Mode: **yes**, undoable. Opacity: **to test**, `setOpacity()` records no undo step | Later |
| Drag to reorder | Low: long lists, small gestures | Possible (`addChildNode`), risky | Dropped |

### Undo and history

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Undo, redo, as the two largest keys | Very high | **Yes.** `edit_undo`, `edit_redo`; each `QAction` also says whether it is available | v1 |
| Undo history: list, jump back | Medium | **To test.** Not in the API. The [Undo History docker][history] holds a standard Qt list that a plugin could reach through `Krita.dockers()`. Depends on Krita's internals | Later, only if it holds |

### Tools and canvas

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Tools: brush, line, fill, gradient, selection, move, transform, color sampler | High | **Yes.** Tool ids are action ids (`KritaShape/KisToolBrush`, `KritaFill/KisToolFill`, `KisToolTransform`…), as [Krita's own Ten Brushes plugin][tenbrushes] does. The tool in use comes from `currentToolChanged(toolId)` | v1 |
| Rotate, reset | High | **Yes.** `Canvas.setRotation()`, `rotation()`, `reset_canvas_rotation` | v1 (steps), later (dial) |
| Mirror view | High: checking a drawing is a constant habit | **Yes.** `Canvas.setMirror()`, action `mirror_canvas` | v1 |
| Zoom: fit, 100 % | Medium | **Yes.** `zoom_to_fit`, `zoom_to_100pct`, `Canvas.setZoomLevel()` | v1 |
| Touchpad zone: two fingers pan, zoom, rotate | High if smooth | **To test.** `Canvas.pan()` and `setPreferredCenter()` are new in the 5.3 line. Smoothness depends on the document | Later |
| Navigator picture | Low | **To test.** `Document.thumbnail()` renders the whole image each time | Dropped for now |

### Action keys, document, animation, island

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Configurable keys (any Krita action) | High: everyone's habits differ | **Yes.** `Krita.actions()` lists them with names and shortcuts; `trigger()` runs one, disabled ones do nothing. Those that open a window are marked "opens in Krita" | v1: one row of 6 keys |
| Save | High | **Yes.** `file_save`. An unnamed file opens Krita's dialog on the PC | v1 |
| Document: name, size, unsaved, zoom | Medium | **Yes.** `name()`, `fileName()`, `width()`, `height()`, `modified()`, `zoomLevel()` | v1, one line |
| Time spent on the drawing | Low | Counted by the Edge while the document is active | Later |
| Animation: play, frames, onion skin | High for a minority | **Yes.** `toggle_playback`, `previous_frame`, `next_frame`, `next_keyframe`, `toggle_onion_skin`, `add_blank_frame`; `currentTime()`, `framesPerSecond()` | Later, a second page |
| Timeline on the Xeneon | Medium | Partial: `Node.hasKeyframeAtTime()` one frame at a time | Dropped |
| Edge Island | Medium | **Yes**, on our side: `useIsland`, see below | v1, minimal |
| Closing files, export, resizing the image | Low, dangerous by accident | Available | Dropped |

**The island** shows only while another view is on the Xeneon (music, Discord): the current brush's picture, its name and
size, and Undo as its one button. Tapping it opens the Edge. Priority `info`, so a call or a game always goes first, and
it goes away when Krita closes or has no document. It never announces unsaved work: that would nag.

## How it connects

```
Xeneon view ── hub WebSocket ── hub module ── named pipe ── Python plugin in Krita ── Krita's API
```

### What Krita ships

Read from the official Windows zip files:

| | Krita 5.3.5 | Krita 6.0.5 |
| --- | --- | --- |
| Status, per [Krita](https://krita.org/en/posts/2026/krita-5.3.5-released/) | Suitable for productive work | More experimental |
| Python | 3.13, embedded, private to Krita | 3.13, same |
| Qt for Python | PyQt5 5.15.11 | PyQt6 6.11.0 |
| Local connections | `QtNetwork`, `socket`, `ssl`, `asyncio` | Same |
| WebSocket | **No `QtWebSockets`**, no `websockets` package | Same |
| Also there | `sqlite3`, `ctypes`, `json` | Same |
| `pip` or extra packages | No | No |

Both are built from the same source and have the same API, but importing the wrong PyQt is
[refused by Krita][init]. The plugin tries PyQt6, then PyQt5, as Krita's own plugins do, and writes enums in full
(`Qt.AlignmentFlag.AlignLeft`), which both accept.

**Supported: 5.3.3 and newer, and 6.0.3 and newer.** 5.2 lacks the signals, the eraser and pen-pressure functions and
`Canvas.pan`. The Edge says so instead of half working.

### The link: a named pipe

The hub module opens `\\.\pipe\raidtech-edge-krita` ([Node `net`](https://nodejs.org/api/net.html)); the plugin connects
with [`QLocalSocket`](https://doc.qt.io/qt-5/qlocalsocket.html), which is a named pipe on Windows. Messages are one JSON
object per line, starting with a protocol version.

Why not the hub's WebSocket: Krita has no WebSocket client, so we would have to write one, and the plugin would become one
more "screen" in the hub's client count. Why not a port: no conflict, no firewall prompt, and a web page cannot reach a
pipe. The plugin is the client, so the order in which Krita and the hub start does not matter: it retries every few
seconds.

Rules for the plugin, because a fault here costs someone their drawing:

- **Never block Krita.** Everything runs from Qt's event loop: no Python thread touching Krita, no `waitFor…` call. The
  freezes documented by the Logitech plugin are the example to avoid.
- **A closed list of commands.** No code, no path, no free text to run. Action ids come from Krita's own list, which the
  user picked from.
- **Errors stay silent in Krita**: caught and sent to the hub's log. By default Krita shows a window for an uncaught
  Python error.

### Which way changes flow

| What | How | Why |
| --- | --- | --- |
| Tool, preset, both colors | Signals from `View` | Exist since 5.3.3 |
| Active view, windows opened and closed | `Window.activeViewChanged`, `Notifier` | The plugin then listens to the new view. It must keep that `View` object alive, or its signals stop |
| File saved, created, closed | `Notifier` | |
| Undo and redo available, mirror on | `QAction.changed`, `toggled` | Standard Qt |
| Size, opacity, flow, eraser, zoom, rotation | Polled, about 4 times a second | No signal |
| Layer list | Polled, about once a second, compared before sending | No signal |

Polling runs only while the Edge is on screen (`onClientsChanged` is not enough: the view says when it opens and closes)
and Krita has a document. The plugin sends differences, not the full state.

From the Edge, a slider being dragged sends at most one value per screen frame and only the latest one counts. Its value
follows the finger, not the echo from Krita, until it is released.

Preset pictures go through the pipe once, are cached in the module's folder under a hash, and are served to the view by
the module's `http()` route.

### Installing the plugin

Krita plugins are a folder and a `.desktop` file in the `pykrita` folder of Krita's resources, and the user has to
[enable them](https://docs.krita.org/en/user_manual/python_scripting/install_custom_python_plugin.html). The Edge does the
first part:

1. **Add the plugin** on the Edge: the hub copies its own files to `%APPDATA%\krita\pykrita\`.
2. The Edge shows the next step, with a picture: in Krita, **Settings → Configure Krita → Python Plugin Manager**, tick
   **Raidtech Edge**.
3. Restart Krita. The Edge notices the connection and opens the main view.

Details to handle:

- The resource folder can be moved: `ResourceDirectory` in `kritarc`.
- The Microsoft Store version keeps it under `%LOCALAPPDATA%\Packages\49800Krita_…\LocalCache\Roaming\krita`
  ([manual](https://docs.krita.org/en/reference_manual/resource_management.html)). Whether its plugin can open our pipe is
  to test.
- Installed and portable versions share the same resources, so one copy serves 5.3 and 6.0.
- The enabled state is a line in `kritarc` (`enable_…` under `[python]`). The hub could write it while Krita is closed and
  save a step, but editing another program's settings needs a clear yes. Not in v1.
- An update of the Edge replaces the plugin's files and asks for a restart of Krita. The protocol version tells an old
  plugin apart from a broken one.
- Removing the Edge must not leave the plugin behind. Modules have no uninstall hook today: until one exists, a **Remove
  the plugin from Krita** button in the Edge's settings.

Krita is under the [GPL](https://krita.org/en/about/license/) and the plugin runs inside it, so publish the plugin's code as
`GPL-3.0-or-later`, in its own folder. The hub and the view stay MIT: they only exchange messages with it.

## Pen, tablet and hands

### Focus

The hub's window [never activates](../ARCHITECTURE.md) when touched, by a finger or a pen, so Krita keeps the focus, its
shortcuts and its active tool. The commands do not depend on focus anyway: they arrive through the plugin, not as simulated
keys. Two exceptions: a text field on the Edge takes the focus while typing (so v1 has none), and an action that opens a
window opens it on the PC, where the Edge cannot close it.

### Will Windows accept the finger while the pen is in use?

This is the question that decided the project. **Yes, except in a zone below the pen**, which can be kept away from the
controls that matter.

- Windows has a setting, **Ignore touch input when I'm using my pen** (Pen & Windows Ink).
- Microsoft says [simultaneous pen and touch has been possible since Windows 10 1607](https://learn.microsoft.com/en-us/windows-hardware/design/component-guidelines/simultaneous-pen-and-touch-validation),
  but also that [touches are canceled when a pen is detected](https://learn.microsoft.com/en-us/windows/apps/develop/input/handle-pointer-input)
  near the surface.
- A developer [reports](https://learn.microsoft.com/en-gb/answers/questions/2116584/how-to-prevent-windows-from-ignoring-touch-input-w)
  that with the setting off, a finger landing **after** the pen is still ignored, in Edge and Chrome on Windows 11. The Edge
  uses the same engine (WebView2).

None of these sources covers a pen and a finger on **two different screens**, so it was tested on 2026-12-24 (Windows 11
build 26300, a 3440 × 1440 screen above a Xeneon), with [a small program](krita-pen-touch-test/PenTest.cs): a window like the
hub's on the Xeneon, a drawing window on the main screen, and the finger's position read from the touchscreen itself, to
count what Windows drops.

**With a real tablet**: Wacom Intuos Pro L, driver 6.4.15, Windows Ink on, tablet mapped to all screens, a right-handed
person. Two passes, one for each value of **Choose which hand you write with** in Windows:

| Case | Windows set to left hand | Windows set to right hand |
| --- | --- | --- |
| Pen away | 10 of 10 | 10 of 10 |
| Pen hovering | 10 of 10 | **3 of 10** |
| Drawing, first try | 11 of 11 | **6 of 10** |
| Drawing at the very bottom, just above the Xeneon | **13 of 17** | **8 of 16** |
| Dragging a slider while drawing | Not cut in 14 s | Not cut in 10 s |

The counts of the two columns do not compare the settings: the pen was not in the same places. In the second pass it stayed
lower, and more often to the left of the finger. The positions do:

- **Set to left hand**, the four losses all have the pen to the **right** of the finger, by 380 to 1150 px.
- **Set to right hand**, the 19 losses all have the pen to the **left** of the finger, by 130 to 1160 px.
- In both, the pen was 330 to 840 px higher than the finger. No touch was lost with the pen higher than that.

So Windows ignores the finger in a zone **below the pen, on the side of the hand chosen in Windows**: where the palm would
rest. Changing the setting moves the zone to the other side; it does not remove it. A first pass, before positions were
recorded, had also lost some touches.

**With a simulated pen**, the zone is on the same side but much smaller, a few hundred pixels at most. The simulation alone
would have hidden most of the problem.

**The cause** is Windows' palm rejection. Microsoft's test guide says a finger
[within 12 cm of the pen](https://learn.microsoft.com/en-us/windows-hardware/design/component-guidelines/simultaneous-pen-and-touch-validation)
may be ignored, and ties the risky side to the same setting.

What follows for the Edge:

- **Undo, size and the other vital controls go at the end of the Xeneon opposite the drawing hand.** For a right-handed
  person with the matching setting, a control at the left end is only at risk while drawing at the bottom left of the
  canvas. The Left-handed switch becomes a need, not a comfort.
- **The Windows hand setting must match the hand.** Set the wrong way, the zone falls on those very controls while drawing in
  the middle of the canvas. Setup reads it (`UISettings.HandPreference`), asks which hand draws, and says when the two differ.
  The Edge never changes it.
- **Controls at the other end can miss a tap** while the pen is low. Nothing vital goes there, and none of them may rely on
  quick repeated taps.
- **Vital controls avoid the top of the Xeneon**, the closest to the pen. Undo and the eraser are at the bottom already;
  size is not, and could swap with them.
- **A slider keeps working** once the finger is down, so a drag is safer than repeated taps.
With the drawing window in another program, as Krita is, that window also kept the focus. `krita-pen-touch-test/run.ps1` runs
the check again, guided, on any tablet.

It should also depend on how Krita receives the pen. [Krita offers two modes](https://docs.krita.org/en/reference_manual/preferences/tablet_settings.html):
Windows Ink, where Windows knows a pen is there, and WinTab, which it recommends for most Wacom tablets. With WinTab and
Windows Ink turned off in the tablet's driver, Windows should see no pen and have nothing to arbitrate. That is reasoning,
not a test.

If another tablet turns out to block touch completely, it goes on a list in the Edge's page.

### A tablet mapped to all screens

A tablet covering the whole desktop has two effects once a Xeneon is connected:

- **The drawing area shrinks and distorts**: part of the tablet now stands for the Xeneon.
- **The pen can reach the Xeneon.** It would press the Edge's buttons like a mouse. The hub's optional mouse fence keeps
  the pointer off the Xeneon but lets through input Windows makes from a pen, so what happens depends on the driver.

The fix is in the tablet's driver: [map it to the monitor Krita is on](https://101.wacom.com/UserHelp/en/Mapping_Full.htm).
Krita's own setting for this (**Map to entire virtual screen** or a custom area, WinTab only) corrects an offset, it does not
choose the monitor. The Edge gives this advice once, during setup. It cannot detect the mapping.

The pen is not blocked on the Edge: with a pen display, tapping it with the pen may be handy.

### Which hand

The hand without the pen. A right-handed painter reaches with the left hand, so what is used most (sliders, undo) is on the
left of the screen and the layers on the right. A **Left-handed** switch mirrors the order of the columns, not their
contents. The dock stays where the shell puts it.

That hand often rests on the keyboard, and the Xeneon is usually further away. Undo stays faster on the keyboard; the Edge
wins for what has no comfortable key: choosing a brush, a color, a layer, an exact size.

## Screens

### Main view, flat (2560 × 720)

See the [mockup](krita-main-view.html). Four columns, nothing scrolls except the presets and the layers:

1. **Brush**: size (logarithmic, so 5 to 20 px is not a hair's width), opacity, flow, then eraser, undo and redo.
2. **Presets**: the user's favorites with their pictures, the current one selected. A segmented choice switches between
   **Favorites** and **All**.
3. **Color**: foreground and background, a palette, recent colors.
4. **Layers**: the list, with the eye on each row, then new and duplicate.

Under columns 2 to 4, one bar: tools, canvas (rotate, mirror, fit, 100 %), then the document's line. Tapping the
document's name opens the row of action keys in place of the tools; the mockup does not show it.

It follows [DESIGN.md](../DESIGN.md): neutral surfaces, the user's accent for selection and sliders, targets of 52 px and
up, no colored glow. Only the pictures and swatches bring color, on a gray that does not bias how they look. That is
also why the Edge has no colored theme of its own.

### Main view, upright (720 × 2560)

The dock is at the bottom. From top to bottom: document line (starting 96 px down, for the islands), layers, palette,
presets (4 per row), tools and canvas on two rows, then sliders, eraser, undo and redo at the bottom, nearest the hand.

In a small iCUE slot: sliders and undo first, then presets. The other parts become tabs.

### States

| State | What shows, flat | Upright |
| --- | --- | --- |
| Krita closed | Centered: the Edge's icon, "Krita is not open", **Open Krita**. No grayed-out panel | Same, stacked |
| Krita not found | "Krita is not on this PC", **Open its page on the PC**, **Look again**, **Show where it is** (same as CockpitSwap) | Buttons stacked |
| Plugin missing | Three numbered steps side by side, the first with **Add the plugin**. Each ticks itself when it can be detected | Steps stacked |
| Plugin added, not enabled | Krita runs but nothing connects: step 2, with a picture of the setting | Same |
| Plugin too old | "Restart Krita to finish the update" | Same |
| Krita too old | "Krita 5.3.3 or newer is needed", with the version found | Same |
| No document | Presets stay visible but inactive; in the middle, recent files (`Krita.recentDocuments()`, file names only) and **New** | Recent files take the top half |
| A window is open in Krita | A line, "Krita is waiting for an answer on the PC". Commands pause | Same |
| Connection lost while painting | The last state stays, dimmed, "Reconnecting…". Krita closed after 5 s: first state | Same |
| Several documents | The document line shows the active one. No switcher in v1 | Same |

The hub tells "closed" from "plugin missing" by looking for the `krita.exe` process.

## What could be shared with Photoshop and Illustrator

Three sessions are writing these concepts in parallel and this one had no notes from the others to compare with. This is
Krita's side only, to be reconciled.

| Shared, likely | Specific to Krita |
| --- | --- |
| The layout: sliders, a picture grid, swatches, a layer list, a bar of keys | The Python plugin and the pipe |
| The components: bar slider, picture tile, swatch grid, layer row, action key editor | Presets with their picture from the API |
| The message shape: `state` differences one way, `set` / `run` the other, protocol version, latest value wins | Tool and action ids |
| The setup and "app closed / plugin missing / no document" screens | Mirror view, canvas rotation as a constant habit, animation |
| Left-handed order, the advice on tablet mapping, the finger-and-pen test | Krita's palettes and color spaces |

The finger-and-pen test serves all three. Illustrator probably shares the least of the layout: it is not built around a
brush and its size.

Do not write a shared library first. Build Krita with its view separated from its link (the view only knows the message
shape), then extract what a second Edge really reuses. Modules can only import a few files from the hub, so sharing
between Edges happens at build time, from a folder in this repository.

## Risks

| Risk | How bad | What to do |
| --- | --- | --- |
| Touches ignored below the pen, on the side of the hand set in Windows | Serious if the layout ignores it: up to half the taps lost when drawing low | Vital controls on the other side and low, the Windows hand setting checked during setup |
| The plugin slows or freezes Krita, or breaks a drawing | Very bad: lost work | Event loop only, light polling, layer changes through undoable actions, long test on a large file |
| Reading layers or presets is slow with big files or thousands of brushes | Medium | Measure; cache; pause while a stroke is in progress |
| Installing in three steps with a restart puts people off | Medium | Steps that tick themselves, a picture of the setting |
| Krita 6 replaces 5.3 as the main version | Low: same API today | Test both on each release |
| Internals (tags, history) change | Low | Optional features that disappear cleanly |
| Few Krita users own a Xeneon | Unknown | Ask the community before v1 is finished |

## Open questions

1. Does the zone where touch is ignored disappear with Windows Ink off (WinTab)? And how often does it get in the way with the controls where the Edge puts them?
2. What do `resources("preset")` and the layer walk cost on a real installation?
3. Does moving a slider during a stroke change that stroke, wait, or disturb it?
4. Do the signals fire reliably in 5.3.5, including after switching documents?
5. Can the Microsoft Store version reach the pipe?
6. The name and logo. "Krita" belongs to its project: ask its team before using it in a product name.

## Recommended v1

**A brush, a color, a layer, an undo, without leaving the canvas.** In order:

1. Setup and the states above.
2. Size, opacity, flow, eraser, undo, redo.
3. Favorite presets with pictures, and all presets.
4. Foreground, background, swap, one palette, recent colors.
5. Layers: list, select, hide, lock, new, duplicate. Thumbnails only if they prove cheap.
6. Tools, rotate, mirror, fit, 100 %, save, six configurable keys.
7. Left-handed order, upright, a minimal island.

Not in v1: animation, color wheel, touchpad zone, tags, undo history, layer opacity.

## First prototype

Small, thrown away afterwards, and it answers the question that matters:

1. **Finger and pen, no Krita plugin.** Done: it works, apart from the zone below the pen. Left to check with
   `krita-pen-touch-test/run.ps1`: Windows Ink off in the tablet's driver, and taps at the left end of the Xeneon, where the
   vital controls would be.
2. **One slider and one key.** A 100-line plugin and a pipe: brush size and undo from the Xeneon. Measure the delay between
   finger and Krita (goal: under 50 ms) and try it in the middle of a stroke.
3. **The costs.** Time `resources("preset")`, the layer walk and thumbnails on a 6000 × 4000 file with 50 layers.
4. **Pull the plug.** Kill the hub and the plugin's connection while painting: Krita must not notice.

Needed: a pen tablet, Krita 5.3.5 and 6.0.5.

[view]: https://github.com/KDE/krita/blob/v6.0.5/libs/libkis/View.h
[canvas]: https://github.com/KDE/krita/blob/v6.0.5/libs/libkis/Canvas.h
[document]: https://github.com/KDE/krita/blob/v6.0.5/libs/libkis/Document.h
[node]: https://github.com/KDE/krita/blob/v6.0.5/libs/libkis/Node.h
[nodecpp]: https://github.com/KDE/krita/blob/v6.0.5/libs/libkis/Node.cpp
[nodemanager]: https://github.com/KDE/krita/blob/v6.0.5/libs/ui/kis_node_manager.cpp
[kritah]: https://github.com/KDE/krita/blob/v6.0.5/libs/libkis/Krita.h
[window]: https://github.com/KDE/krita/blob/v6.0.5/libs/libkis/Window.h
[palette]: https://github.com/KDE/krita/blob/v6.0.5/libs/libkis/Palette.h
[actions]: https://github.com/KDE/krita/blob/v6.0.5/krita/krita.action
[menu]: https://github.com/KDE/krita/blob/v6.0.5/krita/kritamenu.action
[tags]: https://github.com/KDE/krita/tree/v6.0.5/libs/resources
[history]: https://github.com/KDE/krita/blob/v6.0.5/plugins/dockers/historydocker/KisUndoModel.cpp
[tenbrushes]: https://github.com/KDE/krita/blob/v6.0.5/plugins/python/tenbrushes/tenbrushes.py
[init]: https://github.com/KDE/krita/blob/v6.0.5/plugins/extensions/pykrita/plugin/krita/__init__.py
