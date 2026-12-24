// What the plugin reads and changes in Photoshop. No socket and no executeAsModal here, so check-photoshop.mjs can run
// this same file inside Photoshop as a script, without installing the plugin.
const Commands = (() => {
  const { app, action, core } = require("photoshop");

  const play = async (command) => {
    const [result] = await action.batchPlay([command], {});
    if (result && result._obj === "error") throw new Error(result.message || "batchPlay error");
    return result;
  };
  const toolOptions = async () =>
    (
      await play({
        _obj: "get",
        _target: [
          { _property: "currentToolOptions" },
          { _ref: "application", _enum: "ordinal", _value: "targetEnum" },
        ],
      })
    ).currentToolOptions;

  // Undocumented by Adobe: the options of a tool are written back whole, or the missing ones are reset.
  const setToolOptions = async (change) => {
    const options = await toolOptions();
    change(options);
    await play({ _obj: "set", _target: [{ _ref: app.currentTool.id }], to: { ...options, _obj: "currentToolOptions" } });
  };
  const needBrush = (o) => {
    if (!o.brush || !o.brush.diameter) throw new Error("this tool has no brush");
    return o.brush;
  };
  const clamp = (v, min, max) => Math.min(max, Math.max(min, Number(v)));
  const activeLayer = () => {
    const layer = app.activeDocument && app.activeDocument.activeLayers[0];
    if (!layer) throw new Error("no layer selected");
    return layer;
  };
  const step = (by) => {
    const doc = app.activeDocument;
    if (!doc) throw new Error("no document");
    const index = doc.historyStates.findIndex((s) => s.id === doc.activeHistoryState.id);
    const next = doc.historyStates[index + by];
    if (next) doc.activeHistoryState = next;
  };

  // The only things the server may ask for. Keys and numbers, never a descriptor or a script.
  const run = {
    size: (v) => setToolOptions((o) => (needBrush(o).diameter = { _unit: "pixelsUnit", _value: clamp(v, 1, 5000) })),
    hardness: (v) => setToolOptions((o) => (needBrush(o).hardness = { _unit: "percentUnit", _value: clamp(v, 0, 100) })),
    opacity: (v) => setToolOptions((o) => (o.opacity = Math.round(clamp(v, 1, 100)))),
    flow: (v) => setToolOptions((o) => (o.flow = Math.round(clamp(v, 1, 100)))),
    color: (v) => {
      if (!/^[0-9a-f]{6}$/i.test(v)) throw new Error("bad color");
      const color = new app.SolidColor();
      color.rgb.hexValue = v;
      app.foregroundColor = color;
    },
    layerOpacity: (v) => {
      activeLayer().opacity = clamp(v, 0, 100);
    },
    undo: () => step(-1),
    redo: () => step(1),
    brushTool: () => play({ _obj: "select", _target: [{ _ref: "paintbrushTool" }] }),
  };

  const state = async () => {
    const options = await toolOptions().catch(() => ({}));
    const brush = options.brush || {};
    const value = (x) => (x && typeof x === "object" ? x._value : x);
    const doc = app.documents.length ? app.activeDocument : null;
    const layer = doc && doc.activeLayers[0];
    const tool = await core.getActiveTool();
    return {
      tool: tool.title,
      modal: !!tool.isModal,
      size: value(brush.diameter) ?? null,
      hardness: value(brush.hardness) ?? null,
      opacity: value(options.opacity) ?? null,
      flow: value(options.flow) ?? null,
      color: app.foregroundColor.rgb.hexValue,
      doc: doc ? doc.title : null,
      layer: layer ? { name: layer.name, opacity: Math.round(layer.opacity) } : null,
      history: doc ? { count: doc.historyStates.length, name: doc.activeHistoryState.name } : null,
    };
  };

  return { run, state };
})();
