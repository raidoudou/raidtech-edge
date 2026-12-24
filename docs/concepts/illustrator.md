# Concept: an Edge for Adobe Illustrator

A touch companion for Adobe Illustrator on the Xeneon: controls beside the canvas, **never a surface to draw on**.
Concept and a first connection test; the Edge is not built. Working name: **EdgePath**.
Researched on 2026-12-24, when the current version was Illustrator 31.0 (November 2026).

Main view: [`illustrator-mockup.html`](illustrator-mockup.html) (open it at 2560 × 720; made-up content).

**How sure each statement is.** A link means the page was read. "Seen in 30.6" means it was found in the files of an
Illustrator 2026 (30.6) installed on the development PC: its COM type library, its default shortcut file, its plug-ins
folder. That proves a command exists, not that it behaves well. **Tested** means it ran against that 30.6 in the
[first prototype](#first-prototype); *to test* means it did not.

## Verdict

**The connection works, so a small v1 is feasible on COM.** One check is left: a person drawing while the hub reads.
**Not worth building before a Photoshop Edge**, if only one of the two gets made.

The starting view was that Illustrator is the weakest candidate. Checked point by point:

| Starting view | What we found |
| --- | --- |
| Its scripting is old and limited | Old, yes: the language is ExtendScript and the object model has no events. Limited, no: position, color, strokes, artboards, layers, styles, actions and export are all in it. On Windows the hub can reach it with **no plug-in at all**. |
| Few settings change continuously | True. There is no equivalent of brush size and flow. But vector work repeats exact, separate steps (align, unite, nudge by 1 mm, recolor, next artboard), and those suit large buttons. |
| So it is the weakest | Partly. It has the smallest gain per gesture and a narrow audience, but its v1 is cheap: nothing to install, sign or submit at Adobe. |

Main risk: **following the selection live**. Without events, the hub has to ask Illustrator again and again, and
that could disturb drawing. Tested on 30.6, a read is short and the window stays responsive; nobody has drawn with it
running yet.

## Who it is for

People who draw signs, logos, icons, packaging, plans or cut files in Illustrator for hours, with one hand on the
mouse or pen. Not illustrators who mostly paint with brushes: they gain little here.

| Compared with | What it does better | Where the other one wins |
| --- | --- | --- |
| Keyboard shortcuts | Shows the state (which color, which size, which artboard) and needs no memory. Good for commands used ten times a day, not a thousand | Speed for tools, zoom, copy and undo. We do not compete there |
| Stream Deck, Logitech MX Creative Console | Shows this document's own swatches, artboards and sizes, and the exact values of what is selected | Physical keys and dials work without looking. [Logitech's plug-in](https://marketplace.logi.com/plugin/Illustrator/en) already covers stroke width, opacity, alignment, pathfinder and over 400 actions: **a page of shortcut buttons would add nothing** |
| Illustrator's own panels | Targets of 60 px and more, all visible at once, no canvas covered, no trip across the screen | Full depth: appearance stacks, gradients, type. We send people back there |

The rule that follows: **a feature earns its place if it shows something from the document, or replaces a trip to a
small panel.** Otherwise it is a shortcut, and a key does it better.

## Features

Priority: **v1**, **later**, **dropped**. Object names link to the community copy of Adobe's
[scripting guide](https://ai-scripting.docsforadobe.dev/), which lags behind: `selectTool`, `doScript` and
`executeMenuCommand` are missing from its pages but are in the 30.6 type library.

| Feature | Value | How, and how sure | Priority |
| --- | --- | --- | --- |
| **Exact position and size**: X, Y, W, H from a reference point, steps of 0.1 / 1 / 10, number pad | High. Constant in signs, icons and cut files; the panel's fields are tiny | Possible: [`position`, `width`, `height`, `translate()`, `resize()`](https://ai-scripting.docsforadobe.dev/jsobjref/PageItem/). Values are [always in points](https://ai-scripting.docsforadobe.dev/scripting/measurementUnits/), the hub converts. Known fault: scripts that move an object [leave its opacity mask behind](https://aiscripts.medium.com/how-to-move-an-object-together-with-its-opacity-mask-1db621a3444e) | v1 |
| **Rotate** by ±15°, 45°, 90° or a typed angle | Medium | Possible: [`rotate()`](https://ai-scripting.docsforadobe.dev/jsobjref/PageItem/). The current angle of an object is not a plain property: show the step, not the angle | v1 |
| **Align** (6 ways) to selection, key object or artboard | High. The most repeated panel trip | Possible on 30.6+: Adobe [made these commands assignable and recordable in 30.6](https://community.adobe.com/announcements-651/illustrator-30-6-relink-images-quickly-align-distribute-with-keyboard-shortcuts-actions-bug-fixes-and-more-1629772), and a script author [calls them by name](https://aiscripts.medium.com/how-to-move-an-object-together-with-its-opacity-mask-1db621a3444e) (`Horizontal Align Left`, `Align To Artboard`). Names not in Adobe's docs. **Tested**: all six, and left to the artboard | v1 |
| **Distribute** evenly, or with an exact gap | High | **Tested**: `Horizontal Distribute Center`, `Vertical Distribute Center`. An exact gap is computed from [the bounds](https://ai-scripting.docsforadobe.dev/jsobjref/PageItem/) and applied with `translate()` | v1 |
| **Pathfinder**: unite, minus front, intersect, exclude | High | **Tested**, with the expected shapes: `group`, `Live Pathfinder Add`, `Subtract`, `Intersect` or `Exclude`, then `expandStyle`, in one script: one undo step, about 0.1 s. `PathfinderUnite()` also unites | v1 |
| **Order, group, clipping mask** | Medium | Possible: `sendToFront`, `sendToBack`, `group`, `makeMask` (seen in 30.6) through `ExecuteMenuCommand` | v1 |
| **Fill and stroke from the document's swatches** | High. Real colors, large, by group | Possible: [`swatches`](https://ai-scripting.docsforadobe.dev/jsobjref/Swatches/), [`swatchGroups`](https://ai-scripting.docsforadobe.dev/jsobjref/SwatchGroups/), [`fillColor`, `strokeColor`](https://ai-scripting.docsforadobe.dev/jsobjref/PathItem/). CMYK and spot colors shown on the Xeneon are approximate: say so. Gradients and patterns appear as a named tile | v1 |
| **Stroke width**: presets, ± and a bar | High. The nearest thing to a continuous setting | Possible: [`strokeWidth`](https://ai-scripting.docsforadobe.dev/jsobjref/PathItem/). Sent on release in v1; live preview while dragging depends on speed and undo, to test. Reads one stroke, not a stack from the Appearance panel | v1 |
| **Opacity** | Medium | Possible: [`opacity`](https://ai-scripting.docsforadobe.dev/jsobjref/PageItem/) | v1 |
| **Artboards**: list, jump to one | High in documents with many | Possible: [`setActiveArtboardIndex()`](https://ai-scripting.docsforadobe.dev/jsobjref/Artboards/), then the fit command | v1 |
| Artboards: rename, fit to art, rearrange, thumbnails | Medium | Possible: [`name`](https://ai-scripting.docsforadobe.dev/jsobjref/Artboard/), [`fitArtboardToSelectedArt()`, `rearrangeArtboards()`, `imageCapture()`](https://ai-scripting.docsforadobe.dev/jsobjref/Document/). Thumbnails are slow on heavy files: to test | later |
| **Export** the artboard, all of them or the selection as SVG, PDF or PNG | High. Replaces a large dialog | Possible: `ExportForScreens`, `ExportSelectionAsPNG` (seen in 30.6). Goes to a folder chosen once on the PC. **Tested** with `exportForScreens` on a small artboard: 0.1 to 0.4 s, into subfolders `1x`, `SVG`, `PDF`. Heavy files: to test | v1 |
| **Your own buttons**: actions, scripts, menu commands, graphic styles | High for regular users, and what makes it theirs | Actions: `DoScript(action, set)`. Scripts: `DoJavaScriptFile`. Styles: [`applyTo()`](https://ai-scripting.docsforadobe.dev/jsobjref/GraphicStyle/). The object model **does not list actions**: the user types the set and action name once in a PC window. Scripts are read from one folder | v1 |
| **Undo, redo** | Medium, as a safety net after a tap | Possible: [`undo()`, `redo()`](https://ai-scripting.docsforadobe.dev/jsobjref/Application/) | v1 |
| **Layers**: show, hide, lock, make active | Medium. Good on a long touch list | Possible: [`visible`, `locked`](https://ai-scripting.docsforadobe.dev/jsobjref/Layer/), [`activeLayer`](https://ai-scripting.docsforadobe.dev/jsobjref/Document/). Its own page | later (first after v1) |
| **Document check before print or cutting**: RGB objects, missing links, live fonts, strokes under a minimum | High for signs and packaging, and nobody offers it on a side screen | Partly possible from the object model ([`documentColorSpace`, `inkList`](https://ai-scripting.docsforadobe.dev/jsobjref/Document/), [placed files](https://ai-scripting.docsforadobe.dev/jsobjref/PlacedItem/)). Needs a full pass over the document: on demand only, to test | later |
| Document information: name, color mode, artboards, unsaved | Medium, one line in the header | Possible: [`name`, `documentColorSpace`, `saved`](https://ai-scripting.docsforadobe.dev/jsobjref/Document/) | v1 |
| View: zoom, center, rotate the canvas | Low. The wheel and keyboard are quicker | Possible: [`zoom`, `centerPoint`](https://ai-scripting.docsforadobe.dev/jsobjref/View/); `RotateAngle` seen in 30.6 | later |
| Text: size, tracking, styles | Medium | Possible: [character attributes](https://ai-scripting.docsforadobe.dev/jsobjref/CharacterAttributes/) | later |
| **Tools** (pen, selection…) | Low: one letter on the keyboard | Possible: `SelectTool`, `GetSelectedToolName` (seen in 30.6) | dropped as a page; one can be a user's button |
| Gradients, appearance stacks, path points | Low on touch | Partly or not available from scripts | dropped |
| A live picture of the canvas | Low: the canvas is just above | Would need repeated captures | dropped |
| AI generation (Firefly, Concept to Vector) | Not our job, and it spends the user's credits | Not looked into | dropped |

### Edge Island

| Island | Priority | Notes |
| --- | --- | --- |
| "Exported 5 artboards", or "Export failed" | v1 | A pop-up (`notify`), only for an export started from the Xeneon |
| Several objects selected: align left, center, right while another Edge is on screen | later | Useful with music on the Xeneon, but it would come and go with every click on the canvas: only as an option, off by default |
| A permanent "Illustrator is open" pill | dropped | Says nothing the main screen does not |

An island means a new case in `tools/island-lab`, in the commit that builds it.

## How it connects

| | COM automation | CEP extension | UXP plug-in | C++ plug-in | Built-in MCP server |
| --- | --- | --- | --- | --- | --- |
| Available today | **Yes**, official: Adobe names [VBScript next to JavaScript](https://developer.adobe.com/illustrator/); the type library ships with 30.6 | Yes, CEP 12 [since 29.5.1](https://github.com/Adobe-CEP/CEP-Resources/blob/master/CEP_12.x/Documentation/CEP%2012%20HTML%20Extension%20Cookbook.md) | **No.** Private beta was planned by MAX 2026; we found no sign that it opened | Yes, SDK from [Adobe's developer console](https://blog.developer.adobe.com/en/publish/2021/01/an-illustrator-25-1-update-for-plugin-developers) | [Illustrator (Beta) only](https://helpx.adobe.com/illustrator/desktop/connect-with-other-apps-and-tools/about-using-ai-tools-with-illustrator.html) |
| Future | Adobe says [ExtendScript is not affected](https://blog.developer.adobe.com/en/publish/2026/09/investing-in-the-future-of-creative-cloud-extensibility-uxp-comes-to-our-flagship-applications) by the end of CEP. It says nothing about COM | **Ending**: off by default and no new Marketplace entries in December 2028, removed in December 2029 | **The future**: [public beta Q2 2027, general release Q4 2027](https://developer.adobe.com/uxp/migration-center/) | No end announced; [rebuilt for each version](https://mapsoft.com/posts/illustrator-uxp-status.html) | Open: may change with each beta |
| Reaches the hub | The hub calls Illustrator. Nothing to install | Its Node.js side can call the hub | [WebSocket client](https://developer.adobe.com/premiere-pro/uxp/resources/recipes/network), the address declared in its manifest. [One developer got `ws://localhost` working](https://forums.creativeclouddeveloper.com/t/websocket-connection-not-working-in-manifestversion-5/6322) in another Adobe app: to test | Anything | The hub would call a local address with a key the user copies |
| Follows the selection | **No events** in the type library: ask repeatedly | Only [documents and activation](https://github.com/Adobe-CEP/CEP-Resources/blob/master/CEP_12.x/Documentation/CEP%2012%20HTML%20Extension%20Cookbook.md) by itself. Selection needs `AIHostAdapter.aip`, [reported as built in since 30.3](https://community.adobe.com/questions-652/how-to-achieve-preventdefault-in-aihostadapter-aip-1651768) and seen in 30.6 | Unknown until the beta | Yes, the selection notifier | No |
| Install effort | None | Signed package and an installer | Double-click, or the Marketplace | A file per version in Illustrator's folder | Beta app, key to copy |

### Recommendation

**v1 on COM, UXP once it is generally available, no CEP.**

- COM costs the user nothing and the hub is Windows only anyway.
- A CEP extension started now would be switched off by default two years from now. It is only the fallback if polling
  fails and waiting for UXP is not acceptable.
- MCP is made for AI tools. Whether another program may use it is not stated. Watch it, do not build on it.

### How the COM side would work

- A **small helper process**, like the hub's window and tray helpers, holds the connection. If Illustrator hangs, the
  helper is dropped and restarted; the hub never waits on it.
- **It must never start Illustrator.** `CreateObject`
  [launches it, invisible](https://ai-scripting.docsforadobe.dev/scripting/launching/), when it is closed. The helper
  attaches with
  [`GetActiveObject`](https://learn.microsoft.com/en-us/dotnet/api/system.runtime.interopservices.marshal.getactiveobject).
  **Tested**: it finds a running Illustrator, and starts nothing when it is closed.
- **It keeps its connection open.** Tested: the first script of a new connection usually took over 2 s, the next ones 1
  to 50 ms, even after a pause. When Illustrator quits, calls fail at once and the helper goes back to attaching.
- **It looks before it writes.** A dialog disables Illustrator's main window (`IsWindowEnabled`): the helper then sends
  no command, because Illustrator would carry it out behind the dialog.
- **One call per read**: a fixed script returns the whole state as text, instead of dozens of separate properties.
  Reading stops at a set number of objects ("240 objects selected", bounds only).
- **It asks only when useful**: the view is on screen, Illustrator is in front, no mouse button or pen is down, and
  the pointer or keyboard was used since the last read. Swatches, layers and artboards are read less often.
- **The Xeneon sends ids, never code**, as [MODULES.md](../MODULES.md#good-practices) asks. Numbers are checked and
  bounded by the hub; scripts come only from the folder the user picked on the PC.
- File and layer names stay on the PC and out of `hub.log`.

### Supported versions

Recommended: **30.6 and newer**, for native align commands. Adobe also maintains
[29.8 as a long-term version](https://helpx.adobe.com/illustrator/desktop/new-features/release-notes.html); supporting
it means computing alignment ourselves. 31.0 must be tested: our files come from 30.6 only.

## Distribution

**v1 needs nothing from Adobe**: no account, no signature, no fee, no review. The user installs EdgePath from the
Raidtech Edge Store, opens Illustrator, and it connects. That is the best argument for COM.

If a UXP plug-in comes later:

| | Direct `.ccx` file | Adobe Marketplace |
| --- | --- | --- |
| For the user | Double-click, then Creative Cloud asks [whether to trust it](https://developer.adobe.com/photoshop/uxp/2022/guides/distribution/distribution-options/) (documented for Photoshop) | Install from the Creative Cloud app |
| For us | A file in the release | An Adobe ID, a publisher profile and [a review](https://developer.adobe.com/developer-distribution/creative-cloud/docs/guides/submission/overview) |
| Cost | None found | No listing fee found in the pages read; Adobe [keeps 10 %](https://developer.adobe.com/developer-distribution/creative-cloud/docs/guides/faq) of paid sales |
| Watch out | Two installs to explain | To be listed in the EU, a **business address, phone number and email** are required and [shown publicly](https://developer.adobe.com/developer-distribution/creative-cloud/docs/guides/submission/overview) |

CEP, for the record: a [signed ZXP](https://github.com/Adobe-CEP/Getting-Started-guides/tree/master/Package%20Distribute%20Install)
is required, a self-made certificate is accepted, and outside the Marketplace the user needs an extension installer.

## Name and logo

Adobe's [rules for plug-in developers](https://www.adobe.com/legal/permissions/trademarks.html) (read on the page; this
is not legal advice):

- No Adobe trademark in the product's name, and no name confusingly close to one. "Illustrator Edge", "EdgeIllustrator"
  and "AI Edge" are out.
- No Adobe logo or product icon, whole or in part, in our logo, our tile or the software. So no "Ai" letters and
  nothing that recalls its orange tile.
- Compatibility may be stated: "for", "for use with", "compatible with", with the full name.
- Adobe's name must not be the most prominent thing on the page, and nothing may suggest approval.
- The attribution line goes in the README and the Store card: "Adobe and Illustrator are either registered trademarks
  or trademarks of Adobe in the United States and/or other countries."

**Name.** Working proposal: **EdgePath, for use with Adobe Illustrator**. It says vector, and fits EdgeCord and
EdgeStart. One web search found no Illustrator plug-in with that name; that is not a trademark search. If the three
creative Edges should read as a family, choose the three names together.

**Logo.** A curve through one anchor point and its two handles: a general vector drawing idea, not Adobe's pen nib.
Flat tile, dark object, one bright detail, following [DESIGN.md](../DESIGN.md#icons). Tile color to try: a purple such
as `#A04FB8`, away from Adobe's orange and from the colors already in use. The mono version is sketched in the mockup's
dock. The final logo has to be shown as tile and mono beside the other Edges.

## Behaviour while drawing

The hub's window [never takes the focus](../ARCHITECTURE.md), so a tap leaves Illustrator in front. A text field would
break that: it activates the window for the keyboard. So **every number is typed on a pad drawn by the Edge**, never in
a text field.

| Situation | What is known | What the Edge does |
| --- | --- | --- |
| A dialog is open in Illustrator | Adobe documents that a dialog [stops a running script](https://ai-scripting.docsforadobe.dev/scripting/userInteractionLevels/) until it is closed. **Tested** (Move dialog, script alert): calls from outside still answer in about 0.1 s, **and a write changes the document behind the dialog** | Sends no command while the main window is disabled, dims the controls: "Illustrator is waiting for an answer" |
| Our command would open a dialog | The [interaction level](https://ai-scripting.docsforadobe.dev/scripting/userInteractionLevels/) can turn dialogs off | Off for our own commands, put back afterwards. Left on for the user's scripts |
| The user drags or draws | Not documented, **to test by hand** | Never calls while a button or the pen is down |
| The user types text on the canvas | Not documented, **to test by hand** | Align, pathfinder and transform are dimmed |
| A script or action runs | `ActionIsRunning` seen in 30.6; Windows lets a busy program [refuse or delay calls](https://learn.microsoft.com/en-us/windows/win32/api/objidl/nn-objidl-imessagefilter). **Tested**: a read sent during a 9 s script answered 9 s later, when it ended | The button pressed shows progress, the others are dimmed. Only one call is out at a time; taps meanwhile are dropped, not queued |
| Undo | Reported: a script is [usually undone in one step](https://community.adobe.com/questions-652/can-you-suspend-history-or-capture-undo-in-one-function-in-illustrator-804263), menu commands may add their own | **Tested**: one undo for each v1 command, even several menu commands sent in one script |
| Illustrator runs as administrator, the hub does not | Windows generally keeps the two apart, to test | Says so instead of "not connected" |

## Screens

The view shows the work, not a catalogue of commands. What can't be used now is dimmed in place: a button never moves
because the selection changed.

### Main view, flat (2560 × 720)

As in the [mockup](illustrator-mockup.html), left to right:

1. **Header**: document name, color mode, artboards, unsaved changes. Undo, redo, fit, layers on the right. The middle
   stays empty for the Edge Islands.
2. **Artboards**: the list, the current one selected, export under it (the only solid accent button).
3. **Position and size**: reference point, keep ratio, step, then X, Y, W, H and rotation. A tap on a value opens the
   number pad over this card only.
4. **Align and combine**: align to, six alignments, distribute, four pathfinder modes, order, group, mask.
5. **Color**: fill or stroke, the document's swatches by group, stroke width, opacity.
6. **Yours**: the user's buttons; hold to edit.

### Main view, upright (720 × 2560)

One column, dock at the bottom, the first 96 px free for islands. From the top: header; position and size; align and
combine; color; artboards as a row that slides sideways with export; the user's buttons in two columns nearest the
hand. Everything fits without scrolling down; only long lists scroll inside their own area.

### States

| State | Screen |
| --- | --- |
| Illustrator closed | "Illustrator is not open", and an **Open Illustrator** button. Starts only the copy Windows has registered |
| Illustrator not installed, or too old | "EdgePath needs Illustrator 2026 (30.6) or newer", with the version found |
| Starting | "Illustrator is starting", a spinner, no error for the first minute |
| Open but not reachable | "Can't reach Illustrator", the likely cause (administrator, frozen) and **Try again** |
| Waiting on a dialog, or busy | The main view stays, dimmed, with one line in the header |
| No document | "No document open", and up to six recent files if they can be read (to test) |
| Nothing selected | Artboards, export, layers and the user's buttons work. Position and align are dimmed. Color shows the defaults for the next object: "For the next object" |
| One object | Align switches to the artboard, distribute and combine are dimmed |
| Mixed selection | Values that differ show "Mixed"; a value set applies to all |
| Text, image or group selected | Position works. Color is dimmed where the object has no simple fill |
| Locked or hidden object | "Locked", controls dimmed |
| A command failed | A toast in plain words, nothing half done where undo can put it back |

## What could be shared with Krita and Photoshop

Written from the Illustrator side only: the two other concepts were in progress.

| Shared | Specific to Illustrator |
| --- | --- |
| The connection states and their screens | The COM helper (Photoshop also registers a COM object on the same PC, so its attach, timeout and restart parts may be reusable) |
| Number pad, reference point, ± steps, bar with presets | Align, distribute, pathfinder |
| Swatch grid | Swatch groups, spot colors, fill and stroke as a pair |
| The page of the user's own buttons, and its editor | Artboards and vector export |
| Undo, redo, document line, "busy" handling | Points, millimetres and page geometry |
| A UXP plug-in's skeleton and link to the hub, with Photoshop only | |

One contract could serve all three: state, selection, commands by id, capabilities. Build it for the first Edge and
extract it with the second, not before.

## Risks

1. **Polling disturbs drawing**, or is too slow in heavy files. It would sink the live values. Fallback: read on touch
   (values refresh when a finger lands) and keep the rest.
2. **COM is unloved.** It is shipped, but Adobe talks about UXP, and an update can break it: one company's long-used
   COM program [failed often after moving from 26.5.1 to 27.0.1](https://community.adobe.com/questions-652/interop-illustrator-net-c-failing-on-27-01-799521).
   Keep Illustrator behind one interface so UXP can replace COM, and test each Illustrator release.
3. **Undo clutter**: a feature that needs three Ctrl+Z will be hated. Such commands leave v1.
4. **Undocumented command names** can change with a monthly release. Check them at connection and dim what fails.
5. **Audience**: Xeneon owners who also use Illustrator daily. Probably few; ask before building past v1.
6. **Logitech is there already** with physical controls. The document's own content is our only real difference.
7. **Losing someone's work.** Never save, close or overwrite a document from the Xeneon in v1. Exports never replace a
   file without asking.

## Open questions

- Does UXP for Illustrator expose the selection as an event, and does it reach `localhost`? Known in Q2 2027 at best.
- Can the user's actions be listed some other way, for instance from an exported `.aia` file?
- Is `AIHostAdapter` really active by default from 30.3, and is it in the 29.8 long-term version?
- May a program that is not an AI tool use the MCP server when it leaves beta?
- Is "Edge" free next to Adobe's names? Adobe once had web tools called Adobe Edge (from memory, not checked). It
  matters for Raidtech Edge as a whole, not only here.

## Recommended v1

Position and size, align, distribute, combine, swatches, stroke width, opacity, artboards, export, the user's own
buttons, undo and redo. On COM, for 30.6 and newer, flat and upright, in English and French.

Not in v1: layers, document check, text, thumbnails, live preview while dragging, the align island, UXP.

After v1, in order: layers, the document check, then the move to UXP once it is out.

## First prototype

Run on 2026-12-24 against Illustrator 30.6 (French), with made-up documents, never saved. The scripts are in
[`illustrator-prototype/`](illustrator-prototype/): `testdoc.jsx` makes the document, `probe.ps1` times the reads,
`commands.ps1` runs each command and counts the undos. They need Windows PowerShell 5.1 and Illustrator already open.

| Test | Passes if | Result |
| --- | --- | --- |
| Attach, with Illustrator open and closed | Never starts it; reconnects after a restart | **Passed** for attaching and not starting it. After it quits, calls fail at once and it stays closed. Attaching again after a restart was not run |
| Time one read with 1, 50 and 1,000 objects selected | Under 50 ms at 50 objects; a cap that holds at 1,000 | **Passed**: median 31 ms in all three with the 50-object cap (slowest 246 ms); 61 ms reading all 1,000. A heavy real file was not tried |
| Read again and again | No visible hitch | **Passed without a user**: at two reads a second, 2 of 453 window checks took over 50 ms (slowest 121 ms). 788 reads in 45 s: none failed, no window check over 34 ms, no memory growth |
| The same for ten minutes while a person draws, types and drags | No lost keystroke, no cancelled drag | **Not run**: needs someone at the mouse |
| Call it during a dialog | Returns or gives up within 2 s | **Passed**, but writes go through behind the dialog: see [Behaviour while drawing](#behaviour-while-drawing) |
| Call it during a running script | Returns or gives up within 2 s | The call waits for the script to end. Giving up is the helper's job, and whether an abandoned command still runs later was not checked |
| Call it during text editing and isolation mode | Same | **Not run**: to do by hand |
| Run each v1 command, then undo | One step back to the exact state before | **Passed**, 26 commands and combinations out of 26. The user's own actions were not tried |
| Send reads and commands | Illustrator does not take the focus | **Passed**: no focus change in 29 reads and 7 pairs of commands. A real tap on the Xeneon was not tried |
| All of it on 31.0 | Same results | **Not run**: not installed |

The time limits are our targets, not known limits. **If the drawing test fails, stop** and wait for the UXP beta instead
of building on CEP. If it passes, build v1 starting with align and position, the two that prove the idea.
