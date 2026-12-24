# Concept: an Edge for Adobe Photoshop

A touch companion for Adobe® Photoshop® software on the Xeneon: a **remote control**. The user draws in Photoshop, with
their usual pen or mouse; nothing is ever drawn on the Xeneon, and no canvas is shown there.

This is a concept, not a plan of record. Facts come from Adobe's documentation, read on 24 December 2026, and from
developers' reports where Adobe documents nothing. A [prototype](photoshop-prototype/README.md) then tried the main
commands in Photoshop 27.8; what it measured is marked **Measured**.

Mockup of the main view: [`photoshop-mockup.html`](photoshop-mockup.html) (2560 × 720, made-up content).

![Mockup of the main view, flat](photoshop-mockup.png)

## In short

- **Feasible, with one plugin to install.** A UXP plugin inside Photoshop talks to the hub over a local WebSocket. It can
  load when Photoshop starts and needs no open panel.
- **Layers, colors, history and recorded actions rest on documented APIs.** Brush size, hardness, opacity, flow and
  presets do not: they work through `batchPlay` descriptors that developers found themselves.
- **Photoshop does not announce every brush change**, so the Edge has to read the brush regularly.
- **Fast enough, inside Photoshop**: a brush change takes about 10 ms through UXP. Through COM, without a plugin, about
  260 ms: usable, not smooth.
- **Main risk**: whether a change leaves a pen stroke alone, and whether touch works while the pen is near the tablet.
  Only a hand test can tell, and the prototype is ready for it.
- **Recommended v1**: brush, color, layers, history, recorded actions, zoom, for painting and retouching.

### How sure each claim is

| Label | Meaning |
| --- | --- |
| **Measured** | Worked in Photoshop 27.8 with the prototype |
| **Documented** | In Adobe's reference, linked. Still to be checked on a real Photoshop |
| **Reported** | Not documented by Adobe; a developer posted that it works, linked. Can break with an update |
| **To test** | No reliable source either way, or the sources disagree |
| **Not possible** | The API has no way, as far as the documentation shows |

## Who it is for

| User | What they do all day | What the Edge gives them |
| --- | --- | --- |
| **Digital painter**, with a pen tablet | Changes brush, size, opacity and color every few seconds | Brush and color always in sight, under the free hand, with the canvas full screen |
| **Photo retoucher** | Works on a few layers and masks, compares, replays the same actions | Layer opacity and mask density under a finger, adjustments and actions as large buttons |
| **Designer** | Navigates many layers, shows and hides, exports | A layer list that does not cover the artboard, export in one tap |

Painters and retouchers come first. Designers live in long layer trees and text, where a 720 px high list and no
keyboard help less.

### Why not what they already have

| Alternative | What it does well | What the Edge does better |
| --- | --- | --- |
| Keyboard shortcuts | Fastest for one-shot commands | Shows values, sets one exactly, no memory needed, works with the pen in one hand and no keyboard near |
| Stream Deck, MX Creative Console | Physical keys and dials, found without looking. [Logitech lists 174 Photoshop actions](https://marketplace.logi.com/plugin/Photoshop/en) | A color field, a real layer list, brushes by name, direct sliders. A dial stays better for small relative steps |
| Photoshop's own panels | Complete, exact | Frees the main screen, targets of 64 px and more, the canvas keeps the focus |
| Photoshop's panels dragged onto the Xeneon | Free, already works | Those panels are made for a mouse: small targets, and touching them is touching Photoshop |

Say it plainly on the page: this does not replace a keyboard. It replaces trips to the panels.

## Features

API pages cited often: [Photoshop][ps-app], [Document][ps-doc], [Layer][ps-layer], [core][ps-core],
[batchPlay][ps-batch], [event codes][ps-events].

### Brush

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Size | Very high | **Measured**. Read `currentToolOptions`, change `brush.diameter`, write the whole descriptor back to the tool. Setting one field alone [reset the others][f-hardness] | v1 |
| Hardness | High | **Measured**, same way, [working code][f-hardness] (`brush.hardness`). Meaningless for some tips: hide the slider when the field is absent | v1 |
| Opacity and flow | Very high | **Measured**, fields `opacity` and `flow` of the same descriptor. Developers [drive both from sliders][f-brushevents] too, and [blur's strength is its `flow`][f-strength] | v1 |
| Brush presets, by name | High | **Reported**. The list comes from the application's `presetManager` or `brush` property, selection by name, and [two presets with the same name cannot be told apart][f-presets] | v1, favorites chosen by the user |
| Which preset is active | Medium | **To test**. Reading the tool gives an [internal name, not the one users see][f-activename], and Adobe treated the visible name as a feature still to add in [October 2026][f-activename]. The `select` event does carry the real name, so the Edge knows it only after a change made while it is connected | v1, best effort |
| Preset previews | Medium | **Not possible** today, [according to a developer who tried][f-names]. The Edge draws its own dab from size and hardness | Dropped |
| Pen pressure for size and opacity | Medium | **Reported** for [opacity control][f-minopacity] | Later |
| Smoothing, blend mode of the brush | Medium | **To test**, likely in the same descriptor | Later |

### Color

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Foreground and background color | Very high | **Measured** for the foreground: `foregroundColor`, `backgroundColor`, read and write ([Photoshop][ps-app]) | v1 |
| Color field and hue bar | Very high | Drawn by the Edge, sent as a color. **Documented** for the write | v1 |
| Swap, reset to black and white | High | Swap: **documented** (write both). Reset: the same | v1 |
| Recent colors, the user's own palettes | High | Kept by the hub module, no Photoshop API needed | v1 (recent), later (palettes) |
| Photoshop's Swatches panel | Medium | **To test**: no Swatches class in the reference; perhaps through `presetManager` | Later |
| Picking a color on the canvas | Medium | Selecting the eyedropper: like any tool. Holding Alt: see [modifier keys](#keys-held-down) | v1 as a tool |

The Xeneon and the main screen are two different panels, and Photoshop manages its canvas's colors by its own profiles:
the same color can look different on each. The Edge is for choosing, not for proofing.

### Layers and masks

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Layer list, groups | Very high | **Documented**: `document.layers`, [`core.getLayerTree`][ps-core] (23.1+) | v1 |
| Select one or several | High | **Documented**: `activeLayers`, writable with an array since [26.9][ps-log] | v1 |
| Show, hide, lock | High | **Documented**: `visible`, `allLocked` ([Layer][ps-layer]) | v1 |
| Opacity, fill | Very high | **Measured** for `opacity`; `fillOpacity` is documented | v1 |
| Blend mode | High | **Documented**: `blendMode`, 28 modes | v1 |
| New, duplicate, delete, merge, group | High | **Documented** | v1 (new, duplicate, delete), later (rest) |
| Reorder | Medium | **Documented**: `layer.move` | Later: a long drag in a list is easy to get wrong |
| Mask density and feather | High for retouching | **Documented**: `layerMaskDensity`, `layerMaskFeather` | v1 |
| Add a mask, invert it, paint on it | High | **To test** through `batchPlay`: no method in the reference | v1 if the prototype confirms |
| Clipping mask | Medium | **Documented**: `isClippingMask` | Later |
| Thumbnails | Medium | **Documented** ([Imaging API][ps-imaging]) but **risky**: reading pixels while painting with a pen [made the brush cursor flicker][f-cursor] in October 2026, with no answer from Adobe in the thread | Later, and never while painting. v1 shows the layer's kind as an icon |

### Adjustments

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Add an adjustment layer (Curves, Levels, Hue/Saturation…) | High for retouching | **Reported**: [`make` on `adjustmentLayer`][f-adjust]. The reference creates only pixel, group and text layers | v1, six kinds |
| Change its values with sliders | High | **To test**, one descriptor per kind; [reading Curves was reported][f-curves] | Later, starting with Hue/Saturation and Exposure |
| A curve editor | Medium | Same, plus a whole editor to design | Later |

### History, tools, actions

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Undo, redo, last states | Very high | **Measured**: `historyStates`, `activeHistoryState` read and write ([Document][ps-doc]) | v1 |
| Snapshots | Medium | Reading: **documented** (`snapshot`). Making one: **to test** | Later |
| Current tool | High | **Documented**: `app.currentTool`, [`core.getActiveTool`][ps-core] | v1 |
| Change tool | High | **Reported**: `select` with the tool's reference ([example][f-hardness]). `currentTool` is read-only | v1, the user's 12 tools |
| Play a recorded action | Very high | **Documented**: `app.actionTree`, [`Action.play()`][ps-action] | v1 |
| Commit or cancel a transform | High | **Documented**: [`core.endModalToolState(commit)`][ps-core]. When it applies is to test | v1 if confirmed |
| Edit actions | Low | Renaming, deleting: documented. Editing steps: not in the reference | Dropped |

An action can show dialogs, delete layers or save over a file. The Edge plays the actions the user pinned, never lists
all of them as one-tap buttons, and shows which one runs.

### Document, zoom, export

| Feature | Value | Feasibility | Priority |
| --- | --- | --- | --- |
| Name, size, resolution, mode, unsaved changes | Medium | **Documented** ([Document][ps-doc]); `saved` tells whether changes wait | v1 |
| Switch between open documents | Medium | **Documented**: `documents`, `activeDocument` writable | v1 |
| Read the zoom | Medium | **Documented** since 25.1 | v1 |
| Set the zoom | High | `zoom` is read-only. **Reported**: [`setPanZoom`][f-zoom]. Fit and 100 %: menu commands through the **documented** `performMenuCommand`, IDs to record | v1 |
| Pan from a small overview | Medium | **Reported** (same call), but it needs a picture of the canvas: see Thumbnails | Later |
| Save | High | **Documented**: `document.save()` | v1 |
| Export PNG or JPEG | High | **Documented**: `saveAs.png`, `saveAs.jpg`, as a copy. Needs a file entry: the user picks a folder once ([`localFileSystem: request`][manifest]) | v1, one preset; later, several |
| Generative features | Unclear | Some spend the user's credits | Dropped: never spend credits from a stray tap |

### Keys held down

Without a keyboard near, a painter misses Space (pan), Alt (pick a color) and Shift (straight line). The reference shows no way
to simulate a key. The hub could, because Photoshop keeps the focus while the Xeneon is touched. **To test**, later. It
would be a real advantage for tablet users, and it needs care: a key must be released if the finger, the page or the
connection goes away, and the hub accepts only a fixed list of keys.

### The Edge Island

The island is for the moments when the Edge is not on screen (Media, EdgeCord). It uses `useIsland`
([MODULES.md](../MODULES.md#the-edge-island-useisland-hub-016)).

| State | What it shows | Buttons | Priority |
| --- | --- | --- | --- |
| Photoshop in front, a document open | Brush name, size and opacity | Undo, redo | v1, `info` |
| A long action or export runs, started from the Edge | Its name, "Running" | None | v1, `live` |
| Export finished | File name, a few seconds | None | v1, `notify` |
| A transform waits | "Transform open" | Cancel, Apply | With `endModalToolState`, once tested |
| Photoshop behind another program, or closed | Nothing | | v1 |

No permanent island for "Photoshop is open": it would only take room. No percentage either: Photoshop does not give one
for an action. Each state is added to `tools/island-lab` when it is built.

## How it connects

```
Photoshop                          Raidtech Edge Hub                 Xeneon
┌───────────────────┐  WebSocket  ┌───────────────────────┐  ws    ┌────────────┐
│ UXP plugin        │ ──────────► │ hub.js of the Edge    │ ◄────► │ view.js    │
│ loads at startup  │  localhost  │ last known state,     │        │ shows, and │
│ events + polling  │ ◄────────── │ checks every request  │        │ sends ids  │
└───────────────────┘             └───────────────────────┘        └────────────┘
```

UXP plugins are [WebSocket clients only][net]: the hub listens, the plugin calls and calls again until the hub answers.

### The plugin

- **No panel has to stay open.** By default a plugin loads when its panel shows or its command runs. With
  [`"loadEvent": "startup"`][loadevent] (Photoshop 23.1+) it loads shortly after launch. Adobe gives our case, a
  plugin that talks to another process, as a reason to use it. One small panel is still useful: connected or not, version,
  Reconnect.
- **Network permission.** Manifest v5 requires [`requiredPermissions.network.domains`][manifest]. Our entry would be
  `ws://localhost:<port>`. Sources disagree about localhost: entries [without a scheme failed][f-ws6322], entries
  [with `ws://` are said to be valid][f-ws6066], one user [needed `127.0.0.1`][gh321]. `"all"` works but asks the user
  for far too much, so it is a fallback for the prototype only.
- **Test the installed `.ccx`, not only the developer tool.** On Premiere, an installed plugin
  [was refused its local WebSocket at a cold start][f-coldstart] in April 2026, then connected with a retry loop.
  UXP 9.5 also [fixes a Windows cold-start problem with WebSocket status][uxplog]. Which Photoshop version carries 9.5
  could not be confirmed.

### Which door of the hub

| | The hub's own socket (47821) | A small server in the Edge's `hub.js` |
| --- | --- | --- |
| Hub change needed | None | None (a fixed second port) |
| What the plugin receives | Every event of every Edge, Discord's included | Only its own messages |
| What the plugin could call | Any module of the hub | Only this Edge |
| Side effects | Counts as a screen (`onClientsChanged`), so polling never stops | None |
| Message size | 64 KB from the plugin, too little for a very large layer tree | Ours to set |

**Recommended: the Edge's own server**, bound to loopback, on a fixed port because the manifest has to name it. It checks
the `Origin` header like [`server.ts`](../../apps/hub/src/server.ts) does, so a web page cannot pose as the plugin. What
UXP sends as `Origin` is not documented: the first prototype logs it. If it cannot be told apart from a web page, the
plugin's panel asks once for a short code shown on the Xeneon.

### Writing to Photoshop

Every change goes through [`executeAsModal`][modal]. It shapes the whole design:

- **One plugin at a time**, and some menus are disabled meanwhile. Since 25.10 a refused request retries for one second
  by default (`timeOut`), and the error names the plugin that holds the state.
- **After two seconds, Photoshop shows a progress bar.** Calls must stay short.
- **Our own changes are silent**: events are not sent while a normal modal call runs. After each change the plugin reads
  the result and reports it itself.
- **A drag must be one history state.** Measured: 20 layer opacity changes make 20 states. `suspendHistory` groups changes,
  but only inside one modal call. Brush changes add no state.

| Gesture | Proposed behavior |
| --- | --- |
| Brush size, hardness, opacity, flow | Applied during the drag, only the latest value, one call at a time, about 10 per second at most |
| Layer opacity, mask density | The value follows the finger on the Xeneon; Photoshop gets it when the finger lifts. Live only if the prototype shows it is smooth and leaves one history state |
| Buttons | Shown as pressed at once, confirmed or put back when Photoshop answers |

The Xeneon always shows Photoshop's value. A request that fails goes back to the real value with one line saying why.

### Reading from Photoshop

| Source | Covers | Limits |
| --- | --- | --- |
| [`action.addNotificationListener`][ps-events] | `select`, `make`, `set`, `delete`, `move`, `show`, `open`, `close`, `save`… | Only named events: `all` works in developer mode only |
| [`core.addNotificationListener`][ps-events] | Photoshop gaining or losing the front, the user idle | |
| Polling `currentToolOptions` | Brush size, opacity, flow | Needed: in 2021 [those changes sent no event][f-brushevents]; a later report says [the bracket keys send none][f-keys] |

Polling 4 times a second, and only while the view is on screen, Photoshop is in front and no modal state runs. Read the
few properties needed with [`multiGet`][ps-batch]: Adobe warns against reading everything in a shipped plugin. Layers
travel as differences, not as a whole tree.

Requests from the Xeneon carry ids and values, never a descriptor or a script, as [MODULES.md](../MODULES.md) requires.
The plugin holds the fixed list of commands. A general "run this batchPlay" message must not exist.

### Versions

Latest: [Photoshop 28.0][cg28] (November 2026), with a 28.1 in December according to
[Adobe's release notes](https://helpx.adobe.com/photoshop/desktop/whats-new/photoshop-on-desktop-release-notes.html)
(seen through a search result, the page could not be opened).

| Needs | Version |
| --- | --- |
| `loadEvent: startup` | 23.1 |
| Manifest v5 in full, core events | 23.3 |
| Reading the zoom | 25.1 |
| `executeAsModal` retry | 25.10 |
| Selecting several layers with an array | 26.9 |

**Recommended minimum: 26.9** (July 2025). It avoids two code paths and leaves the previous main version supported.
Test on the last 26.x, on 27.x and on 28.x: [27.9 changed the UI layer under plugins][uichange], and users
[reported very slow plugins since 27.8][slow].

### If UXP falls short

| Alternative | Gives | Cost |
| --- | --- | --- |
| Keyboard shortcuts sent by the hub | Tools, undo, brush steps, keys held; no plugin | Blind: no values, depends on the user's shortcuts and keyboard. Good **complement** |
| ExtendScript driven from Windows (COM) | **Measured**: brush, color, layer opacity, history, brush names, with **nothing to install**. The focus stays where it is | About 125 ms for any call, 260 ms for a brush change: a slider moves by jumps. No events, so it must poll. Adobe has [no plan to remove ExtendScript][legacy] but does not develop it. **The fallback**, or a first try before installing the plugin |
| CEP panel | Older, well known | On its way out: Adobe schedules its [removal for December 2029][roadmap]. No |
| [Hybrid plugin][hybrid] (UXP + C++) | Native speed, the C++ SDK | Administrator password at each install, three architectures for the Marketplace. Last resort |

## Distribution

| Path | For the user | For us |
| --- | --- | --- |
| **Developer mode** | Not for users: a developer tool and a setting | Free, for the prototype |
| **`.ccx` file** | Double-click, Creative Cloud opens, [two warnings][package] that the plugin is not verified by Adobe, then install | Free, no review, no package signature needed. Updates are ours to manage |
| **Creative Cloud Marketplace** | Install from Creative Cloud, no warning, updates handled by Adobe | [Review of every version, target 10 business days][review]. An Adobe account and a publisher profile. No listing fee was found in Adobe's pages; Adobe's share concerns paid plugins |

Points that matter for the Marketplace:

- **European users see the plugin only if the publisher gives [trader information][listing].** Without it, the listing is
  hidden in the EU. Decide what may be made public before choosing this path.
- **A companion app is allowed** if the description says so and links to it, and reviewers must be able to install it.
  Adobe's guide says [languages are tested on Mac][review], while the hub is Windows only: ask Adobe before submitting.
- The listing needs a privacy policy, terms, a support contact, icons and a 1360 × 800 screenshot.
- **Two plugin IDs**, [one per channel][pkg2]: a Marketplace ID in a file distributed elsewhere can make the install fail.

**Recommended**: `.ccx` first, Marketplace once the Edge has proved itself.

What a user would do, with the `.ccx`:

1. Install the Edge from the Store, as any other.
2. Open it. It says "One plugin to add to Photoshop", with **Install the plugin**.
3. Creative Cloud opens on the main screen and shows its two warnings. The Xeneon explains them beforehand, in the same
   words, so nobody is surprised.
4. The Edge says "Connected" by itself. If Photoshop was open, it may have to be restarted (to test).

The `.ccx` travels with the Edge, pinned and checked by the catalogue like its other files. The two parts have their own
versions: they exchange them when they connect, and the Edge offers the update when the plugin is too old. Adobe's
[command-line installer][upia] could do step 3 without the user, but the warnings exist for a reason: leave them.

## Name and logo

What Adobe's [trademark rules][tm] say, for us:

| Rule | So |
| --- | --- |
| No Adobe trademark in a product name, or one confusingly similar | Not "PhotoshopEdge", "EdgeShop", "PsEdge" or "PhotoEdge Shop" |
| Compatibility is said with "for", "for use with", "compatible with" | "EdgeBrush, for use with Adobe® Photoshop® software" |
| Never shortened, no possessive, not the largest thing on the page | Never "Ps", "Photoshop's brushes" or a title led by Photoshop |
| No Adobe logo or product icon, whole or in part, in a logo or a tile | No blue square with two letters, no copy of Adobe's tool icons |
| No suggestion of approval by Adobe | "Not affiliated with Adobe" and the trademark line, on the README, the Store and the plugin |

The Marketplace review [rejects branding mistakes at once][review], and its plugin name must be plain ASCII.

**Working name: EdgeBrush**, like EdgeCord and EdgeStart. A quick web search showed no product with that name; it is not a
trademark search. It goes with EdgePath, the Illustrator concept's working name. It suits painters better than
retouchers, and it would also suit Krita, so the three names must be chosen together. Others: CanvasSide, SideCanvas. The module id should be neutral and final from the start (`edgebrush`).

**Logo**, following [DESIGN.md](../DESIGN.md#icons): an ochre tile (`#D99A2B`, a color no built-in uses and far from
Photoshop's blue), a dark ink canvas with its hard shadow, one light brush stroke running off its edge. The mockup's dock
shows a rough mono version. The real one gets its own pass beside the other Edges.

Interface text uses "Photoshop" only to name the program ("Photoshop is closed"), never as the title of a view.

## With a pen and a tablet

What is known from our side: touching the Xeneon does not activate the hub's window
([ARCHITECTURE.md](../ARCHITECTURE.md)), so Photoshop keeps the keyboard and stays in front.

| Situation | What should happen | Certainty |
| --- | --- | --- |
| Touching a slider between two strokes | The brush changes, the next stroke uses it | To test, first |
| Touching **during** a stroke | The change waits for the end of the stroke, never cuts it | To test, first. No source found |
| Pen near the tablet while a finger touches the Xeneon | Both work | **To test early**. [Reports say][pentouch] Windows can ignore a finger while a pen is in use, even with that setting off; no source covers a pen and a finger on two different devices. With Windows Ink off in the tablet driver the problem may not arise. If it does, the free hand works only with the pen lifted, and the concept loses much of its value |
| A dialog is open (Curves, Export, Preferences) | Changes are refused; the Edge says so and greys what cannot work | Refusal documented ([executeAsModal][modal]). Whether the plugin still answers meanwhile: to test |
| Free Transform or text being edited | Cancel and Apply on the Xeneon | Command documented, conditions to test |
| An action or a filter runs | "Photoshop is busy", with the last values kept, greyed | Same |
| Another plugin holds the modal state | Its name, given by Photoshop since 25.10 | Documented |

**Tablet mapped to all screens.** Wacom's default [covers every display][wacom]. The Xeneon then takes a part of the
tablet: drawing gets coarser, and the pen can land on the Xeneon's buttons. Setup should advise mapping the tablet to the
painting screen, or to a portion. "Keep the mouse off the Xeneon" is not a full answer: `MouseFence` lets pen input
through on purpose (its signature is the same family as touch), and stops only a tablet that acts as a mouse. A pen tap
on the Edge does no harm, since the window does not activate.

**Pen displays** (drawing on the screen): the hand covers the canvas, so the Xeneon above or beside it is worth even more.

**Left-handed users**: the free hand is on the other side. The view can be mirrored with one setting.

## Screens

The Edge follows the shell's look ([DESIGN.md](../DESIGN.md)): neutral grays, because color around a canvas misleads the
eye. No glow, no animation while painting. Only the color field and the swatches carry color.

### Main view, flat (2560 × 720)

Left to right, as in the mockup. The most used parts are the largest; nothing scrolls except lists.

| Zone | Content |
| --- | --- |
| Top bar | Document (tap: the other open ones), size and mode, **Paint / Retouch**, zoom, Export, Save |
| Tools | 12 tools chosen by the user, the current one with the selection recipe |
| Brush | 8 favorite presets, then four bar sliders: size, hardness, opacity, flow. − and + for one step |
| Color | Hue and field, foreground and background with swap, recent colors |
| Layers | Actions on top, the list, then blend mode and opacity of the selected layer |
| History | Undo and redo, last states, pinned actions |

The size slider is not linear: half of its length covers 1 to 100 px. Sliders set a value from where the finger moves,
not where it lands, so a stray touch does not jump from 20 px to 2,000.

**Retouch** keeps the top bar, the brush sliders, the layers and the history. Tools become the retouching ones, color gives
way to six adjustments, mask density and feather, and a larger set of pinned actions. The Edge opens on the last page
used. It does not switch by itself: controls that move under the finger are worse than one tap.

### Main view, upright (720 × 2560)

One column, dock at the bottom, everything the free hand needs in the lower half: top bar on two lines (starting 96 px
down, to leave the islands their room), layers (8 rows) with blend mode and opacity, color, brush presets in two rows of
four, four sliders, tools in two rows of six, then undo, redo and four pinned actions right above the dock.

In a small slot (iCUE): sliders and undo only, then color, as room allows.

### States

| State | How it is known | Flat and upright |
| --- | --- | --- |
| **Photoshop closed** | The hub looks for `Photoshop.exe`, as CockpitSwap does for its program | One centered card: "Photoshop is closed", **Open Photoshop**. Upright: same card, button in the lower half |
| **Plugin missing** | Photoshop runs, no connection after 20 seconds | "One plugin to add to Photoshop", three numbered steps, **Install the plugin**, then "Waiting for Photoshop". After an earlier success it reads "Photoshop does not answer", with **Try again** |
| **Plugin too old or too new** | Versions exchanged at connection | A line in the top bar and an Update button; the view keeps working if the change is minor |
| **Photoshop too old** | Its version, given by the plugin; below the minimum the plugin does not install | "Photoshop 26.9 or newer is needed" |
| **No document** | `documents` is empty | Tools, brush and color stay. The layers zone says "No document open", history is empty, zoom and save are greyed |
| **Dialog open or command running** | Our request is refused, or no answer to a regular check | Everything greyed at once but readable, one line on top: "Finish the open dialog in Photoshop". Cancel and Apply when a transform allows it. Comes back by itself |
| **Tool without a brush** (Move, Crop) | `getActiveTool` | Brush sliders greyed, with "Pick a brush tool". Same place, so nothing moves |
| **Several layers selected** | `activeLayers` | "3 layers", opacity shows a dash until it is set |
| **Locked layer** | `allLocked` | A lock on the row, opacity greyed, the lock itself still works |
| **Request refused** | Error from Photoshop | The control goes back, one toast with the reason |

## Shared with Krita and Illustrator

Three programs, three different connectors, and probably one user interface kit. The two other concepts are being written at
the same time (`krita.md`, `illustrator.md`).

| Part | Krita | Photoshop | Illustrator |
| --- | --- | --- | --- |
| Bar sliders with relative drag, color field, recent colors, layer rows, undo and actions blocks | Shared | Shared | Shared, minus the brush |
| Connection states, setup card, version check, modal banner | Shared | Shared | Shared |
| Messages between plugin and hub (state, change, refusal, latest value wins) | Shared idea, same names | Same | Same |
| Connector | Its own (a Python plugin) | UXP | **Not UXP yet**: absent from the manifest's [list of hosts][manifest], general release [scheduled for Q4 2027][roadmap]. Its concept starts with COM, driven by the hub |
| Blend modes, adjustments, actions, mask density | Its own | Specific | Its own |

Build the first Edge completely, then extract what the second one really shares. **Keep separate Edges**: separate installs,
versions and names, and nobody wants a plugin for a program they do not have. The parts can live in this repo and be
bundled in each.

**Specific to Photoshop**: the modal state, `batchPlay`, recorded actions, adjustment layers, the Marketplace, Adobe's
trademark rules.

**Order**: Krita first still looks right. It lets us settle the interface and the pen questions with a free program and no
Adobe installation path. Photoshop's prototype is short enough to run in parallel, and its result decides whether the
Edge is worth starting at all.

## Risks

| Risk | Likelihood | Effect | What we do |
| --- | --- | --- | --- |
| A change disturbs the pen stroke | Unknown (speed itself is good through UXP) | Kills the best feature | Hand test first; fall back to applying between strokes |
| Pen near the tablet blocks touch on the Xeneon | Unknown | Two-handed use lost | Test with a real tablet in the first hour |
| Undocumented brush descriptors change with an update | Medium | Brush zone breaks | One file for all of them, a check at connection, hide what fails, test each Photoshop beta |
| The local WebSocket is refused to the installed plugin | Medium | Nothing works | Test the `.ccx` at a cold start; retry loop; `127.0.0.1`; pairing over HTTP |
| Installation warnings put people off | Medium | Fewer users | Explain first, Marketplace later |
| Adobe's review refuses a Windows-only companion | Low to medium | No Marketplace | Ask before submitting; `.ccx` remains |
| No supported way to install the plugin without the Creative Cloud app | Certain | Those users have no plugin | The COM connection, slower. Copying it to the user's Adobe folder fails (tried in 27.8); the shared folder needs an administrator |
| Photoshop crashes | Seen once, in the AMD graphics driver, shortly after a check; not in the next four runs | Lost work, and the Edge gets the blame | Cause unknown: watch for it in every test |
| Two versions to keep in step (Edge and plugin) | Certain | Support work | Version check, plugin shipped inside the Edge |

## Open questions

1. Does touch still work while the pen hovers over the tablet?
2. What happens to an `executeAsModal` call sent during a stroke: refused, queued, or does it cut the stroke?
3. How long does a brush change take from finger to Photoshop through the plugin (socket and `executeAsModal` included), and
   on 26.x and 28.x?
4. Does a brush change get into an action being recorded? (Into the history: no, measured.)
5. Which `Origin` does a UXP WebSocket send, and which form of `domains` works in an installed plugin?
6. Do the plugin's timers and socket keep running while a dialog is open?
7. Which events does Photoshop 28 send for the brush, undo and layer changes?
8. Are Swatches readable? Does `select` on a brush always carry the visible name?
9. Does Adobe accept a listing whose companion app is Windows only?

## Recommended v1

**Paint and Retouch, on Windows, Photoshop 26.9 and newer, in English and French.**

1. Brush: size, hardness, opacity, flow, eight favorite presets
2. Color: field, foreground and background, recent colors
3. Layers: list, select, show and hide, opacity, blend mode, new, duplicate, delete, mask density
4. Undo, redo, last states
5. Twelve tools, six pinned actions, six adjustment layers
6. Zoom, save, export one PNG or JPEG preset
7. All the states above, the small island
8. `.ccx` installed from the Edge

Left out on purpose: thumbnails, adjustment sliders, curves, reordering, swatches, keys held down, generative features.

If the brush proves unreliable, a smaller v1 remains fully documented: layers, color, history, actions, export. It would
be a **retouching** Edge, with another name.

## First prototype

**Goal**: answer questions 1 to 7. No design, thrown away afterwards. It is written, in
[`photoshop-prototype/`](photoshop-prototype/README.md), with its measurements: a plugin, a small server, a plain page for
the Xeneon, and the COM connection to compare. **Still open**: the plugin has not been installed in Photoshop (that needs the
Creative Cloud app), and nobody has painted with it.

| Test | Good enough |
| --- | --- |
| Size slider dragged for 10 seconds between strokes | Median under 100 ms, nothing over 300 ms, no progress bar |
| Same, while the other hand paints | No stroke cut, no missing dab, cursor stays a brush |
| Touch with the pen hovering | The Xeneon answers |
| Layer opacity drag | One history state |
| Brush changed with `[` `]`, the options bar, another preset | Seen on the Xeneon within half a second |
| Curves open, Free Transform open, a long action running | The page knows, and recovers by itself |
| `.ccx` installed, PC restarted, Photoshop started before and after the hub | Connects every time, 10 out of 10 |

Run it on a small and on a large document (over 100 layers), with a mouse, then a real tablet. If the first three fail,
stop, or reduce to the retouching Edge.

[ps-app]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/classes/photoshop
[ps-doc]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/classes/document
[ps-layer]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/classes/layer
[ps-action]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/classes/action
[ps-core]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/media/photoshopcore
[ps-batch]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/media/batchplay
[ps-events]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/media/eventcodes
[ps-imaging]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/media/imaging
[ps-log]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/changelog/
[modal]: https://developer.adobe.com/photoshop/uxp/2022/ps-reference/media/executeasmodal
[loadevent]: https://developer.adobe.com/photoshop/uxp/2022/guides/uxp-guide/uxp-misc/manifest-v4/photoshop-manifest/
[hybrid]: https://developer.adobe.com/photoshop/uxp/2022/guides/hybrid-plugins/
[legacy]: https://developer.adobe.com/photoshop/uxp/2022/guides/legacy-extensibility/
[roadmap]: https://developer.adobe.com/uxp/migration-center/
[package]: https://developer.adobe.com/photoshop/uxp/2022/guides/distribution/packaging-your-plugin/
[manifest]: https://developer.adobe.com/uxp/guides/explanation/concepts/manifest/
[net]: https://developer.adobe.com/uxp/guides/how-to/recipes/network/
[uxplog]: https://developer.adobe.com/uxp/uxp-api/changelog
[review]: https://developer.adobe.com/uxp/guides/how-to/distribution/review-guidelines/
[listing]: https://developer.adobe.com/uxp/guides/how-to/distribution/listing/
[pkg2]: https://developer.adobe.com/uxp/guides/how-to/distribution/package/
[upia]: https://blog.developer.adobe.com/en/publish/2022/03/how-to-install-uxp-plugins-using-command-line-tools
[uichange]: https://blog.developer.adobe.com/en/publish/2026/06/upcoming-photoshop-ui-changes-test-your-uxp-plugin-now
[slow]: https://community.adobe.com/announcements-698/updates-to-modernize-uxp-plugins-in-photoshop-1561354
[tm]: https://www.adobe.com/legal/permissions/trademarks.html
[cg28]: https://cgchannel.com/2026/11/adobe-releases-photoshop-28-0
[wacom]: https://101.wacom.com/UserHelp/en/Mapping_Full.htm
[pentouch]: https://learn.microsoft.com/en-gb/answers/questions/2116584/how-to-prevent-windows-from-ignoring-touch-input-w
[gh321]: https://github.com/AdobeDocs/uxp-photoshop/issues/321
[f-hardness]: https://forums.creativeclouddeveloper.com/t/how-to-change-brush-hardness-without-changing-its-size-via-batchplay/4385
[f-strength]: https://forums.creativeclouddeveloper.com/t/brush-strength/5946
[f-minopacity]: https://forums.creativeclouddeveloper.com/t/setting-minimum-brush-opacity/3104
[f-brushevents]: https://forums.creativeclouddeveloper.com/t/no-photoshop-brush-events-is-this-still-correct/3965
[f-keys]: https://forums.creativeclouddeveloper.com/t/how-can-i-listen-to-key-press-events-in-photoshop/6386
[f-presets]: https://forums.creativeclouddeveloper.com/t/how-to-get-all-brush-or-tool-presets/7168
[f-activename]: https://forums.creativeclouddeveloper.com/t/11437
[f-names]: https://community.adobe.com/t5/photoshop-ecosystem-discussions/how-to-get-actual-brush-display-names-not-internal-names-in-uxp-6/m-p/15524862
[f-cursor]: https://forums.creativeclouddeveloper.com/t/12302
[f-adjust]: https://forums.creativeclouddeveloper.com/t/3543
[f-curves]: https://forums.creativeclouddeveloper.com/t/6747
[f-zoom]: https://forums.creativeclouddeveloper.com/t/3569
[f-ws6322]: https://forums.creativeclouddeveloper.com/t/websocket-connection-not-working-in-manifestversion-5/6322
[f-ws6066]: https://forums.creativeclouddeveloper.com/t/6066
[f-coldstart]: https://forums.creativeclouddeveloper.com/t/11881
