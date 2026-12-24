// Runs the plugin's own commands (plugin/commands.js) in the real Photoshop, as a UXP script: nothing to install.
//   node check-photoshop.mjs "C:\...\Photoshop.exe"
// Photoshop must be open. The check works in a new document of its own, closes it, and puts the brush and color back.
// It does not cover main.js: a script has no network, so the socket needs the installed plugin.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const exe = process.argv[2];
if (!exe || !fs.existsSync(exe)) throw new Error('usage: node check-photoshop.mjs "<path to Photoshop.exe>"');
const here = path.dirname(fileURLToPath(import.meta.url));
const name = `edgebrush-check-${Date.now()}.json`;

async function inside(fileName) {
  const { app: ps } = require("photoshop");
  const out = { checks: [], times: {} };
  const same = (what, got, want) => out.checks.push({ what, got, want, ok: got === want });
  const timed = async (key, values) => {
    const t = [];
    for (const v of values) {
      const from = performance.now();
      await Commands.run[key](v);
      t.push(performance.now() - from);
    }
    t.sort((a, b) => a - b);
    out.times[key] = { n: t.length, median: t[t.length >> 1], max: t[t.length - 1] };
  };
  let doc;
  let before;
  try {
    doc = await ps.documents.add({ width: 1600, height: 1000, name: "edgebrush-check" });
    await doc.createPixelLayer({ name: "check" });
    await Commands.run.brushTool();
    before = await Commands.state();
    const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    await timed("size", range(20, (i) => 30 + i * 4));
    await timed("hardness", range(20, (i) => 10 + i));
    await timed("opacity", range(20, (i) => 40 + i));
    await timed("flow", range(20, (i) => 20 + i));
    await timed("color", range(20, (i) => `d98b${(20 + i).toString(16)}`));
    let s = await Commands.state();
    same("size", Math.round(s.size), 106);
    same("hardness kept its own value", Math.round(s.hardness), 29);
    same("opacity", s.opacity, 59);
    same("flow", s.flow, 39);
    same("color", String(s.color).toLowerCase(), "d98b27");
    const steps = s.history.count;
    await timed("layerOpacity", range(20, (i) => 90 - i));
    s = await Commands.state();
    same("layer opacity", s.layer.opacity, 71);
    out.historyStatesFor20LayerChanges = s.history.count - steps;
    await Commands.run.undo();
    same("undo", (await Commands.state()).layer.opacity, 72);
    await Commands.run.redo();
    same("redo", (await Commands.state()).layer.opacity, 71);
    let refused = "";
    try {
      await Commands.run.color("<script>");
    } catch (e) {
      refused = e.message;
    }
    same("bad color refused", refused, "bad color");
  } catch (e) {
    out.failure = String((e && e.stack) || e);
  }
  try {
    if (before) for (const key of ["size", "hardness", "opacity", "flow", "color"]) if (before[key] != null) await Commands.run[key](before[key]);
    if (doc) doc.closeWithoutSaving();
  } catch (e) {
    out.failure = `${out.failure || ""} cleanup: ${e}`;
  }
  const folder = await require("uxp").storage.localFileSystem.getTemporaryFolder();
  const file = await folder.createFile(fileName, { overwrite: true });
  await file.write(JSON.stringify(out));
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgebrush-check-"));
const script = path.join(dir, "check.psjs");
fs.writeFileSync(script, `${fs.readFileSync(path.join(here, "plugin", "commands.js"), "utf8")}\n${inside}\nawait inside(${JSON.stringify(name)});\n`);
spawn(exe, [script], { stdio: "ignore", detached: true }).unref();

const store = path.join(os.tmpdir(), "Adobe", "UXP", "PluginsStorage");
const end = Date.now() + 45_000;
let found;
while (!found && Date.now() < end) {
  await new Promise((r) => setTimeout(r, 500));
  if (fs.existsSync(store)) found = fs.readdirSync(store, { recursive: true }).find((f) => path.basename(String(f)) === name);
}
fs.rmSync(dir, { recursive: true, force: true });
if (!found) throw new Error("no answer from Photoshop in 45 s (closed, a dialog open, or the script was refused)");
await new Promise((r) => setTimeout(r, 200));
const out = JSON.parse(fs.readFileSync(path.join(store, String(found)), "utf8"));
fs.rmSync(path.join(store, String(found)));
for (const c of out.checks) console.log(`${c.ok ? "ok  " : "FAIL"} ${c.what}: ${c.got}${c.ok ? "" : `, expected ${c.want}`}`);
for (const [key, t] of Object.entries(out.times)) console.log(`time ${key}: median ${t.median.toFixed(0)} ms, max ${t.max.toFixed(0)} ms (${t.n})`);
console.log(`history states for 20 layer opacity changes: ${out.historyStatesFor20LayerChanges}`);
if (out.failure) console.log(`FAIL ${out.failure}`);
process.exit(out.failure || out.checks.some((c) => !c.ok) ? 1 : 0);
