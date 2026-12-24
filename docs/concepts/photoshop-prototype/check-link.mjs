// Checks the server and the plugin's connection (the real main.js) against a made-up Photoshop.  node check-link.mjs
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 47836;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (what, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${what} ${ok ? "" : JSON.stringify(detail)}`);
};
const startServer = async () => {
  const p = spawn(process.execPath, [path.join(here, "server.mjs")], { env: { ...process.env, PORT, NO_COM: "1" }, stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((r) => p.stdout.once("data", r));
  return p;
};

// ---------- A made-up Photoshop: each change takes 60 ms ----------
const fake = { size: 20, applied: [], frozen: false, listener: undefined, stopped: false };
const change = (key) => async (v) => {
  while (fake.frozen) await wait(20);
  await wait(60);
  fake.applied.push([key, v]);
  if (key === "size") fake.size = v;
};
class Socket extends WebSocket {
  constructor(url) {
    if (fake.stopped) throw new Error("stopped");
    super(url.replace("47835", String(PORT)));
    fake.socket = this;
  }
}
vm.runInNewContext(fs.readFileSync(path.join(here, "plugin", "main.js"), "utf8"), {
  WebSocket: Socket,
  performance,
  document: { querySelector: () => null },
  setTimeout,
  setInterval: (f, ms) => setInterval(() => fake.frozen || f(), ms), // a frozen Photoshop runs no timer
  Commands: {
    run: { size: change("size"), undo: change("undo"), color: async () => { throw Object.assign(new Error("modal"), { number: 9 }); } },
    state: async () => ({ tool: "Brush", size: fake.size, doc: "Made up", layer: null, history: null }),
  },
  require: (m) =>
    m === "uxp"
      ? { host: { version: "0.0" }, versions: { uxp: "fake" } }
      : { action: { addNotificationListener: (_, f) => (fake.listener = f) }, core: { executeAsModal: (f) => f() } },
});

// ---------- The checks ----------
await wait(1200); // the plugin is there first, the server starts later
let server = await startServer();
const refused = (url, origin) =>
  new Promise((r) => {
    const w = new WebSocket(url, { headers: { origin } });
    w.onopen = () => (w.close(), r(false));
    w.onerror = () => r(true);
  });
const got = [];
const openPage = () =>
  new Promise((r, no) => {
    const w = new WebSocket(`ws://localhost:${PORT}/`, { headers: { origin: `http://localhost:${PORT}` } });
    w.onmessage = (e) => got.push(JSON.parse(e.data));
    w.onopen = () => r(w);
    w.onerror = no;
  });
const last = () => got.filter((m) => m.t === "state").at(-1);

check("a web site cannot pose as the plugin", await refused(`ws://localhost:${PORT}/plugin`, "https://example.com"));
check("nor can a local page", await refused(`ws://localhost:${PORT}/plugin`, `http://localhost:${PORT}`));
check("a web site cannot use the page's socket", await refused(`ws://localhost:${PORT}/`, "https://example.com"));
let page = await openPage();
await wait(5000);
check("the plugin connects to a server started later", last()?.uxp === true && last().state?.size === 20, last());

const put = (key, value, touch) => page.send(JSON.stringify({ t: "set", key, value, touch }));
for (let i = 1; i <= 40; i++) {
  put("size", 100 + i, i);
  await wait(8);
}
await wait(500);
const sizes = fake.applied.filter(([k]) => k === "size").map(([, v]) => v);
check("a fast drag ends on the last value", sizes.at(-1) === 140 && last().state.size === 140, sizes);
check("and skips the values in between", sizes.length < 12, sizes.length);
for (let i = 0; i < 3; i++) put("undo", undefined, 50 + i);
await wait(500);
check("three taps on Undo undo three times", fake.applied.filter(([k]) => k === "undo").length === 3);
put("color", "ffffff", 60);
await wait(200);
check("a refusal is reported", last().problem === "Photoshop is busy", last().problem);
put("eval", "app.quit()", 61);
await wait(150);
check("an unknown command never reaches Photoshop", !fake.applied.some(([k]) => k === "eval") && !got.some((m) => m.touch === 61));
fake.listener("select");
await wait(100);
check("Photoshop's events are passed on", got.some((m) => m.t === "event" && m.name === "select"));

fake.frozen = true;
await wait(2300);
check("a frozen Photoshop is noticed", last().problem === "Photoshop does not answer", last().problem);
fake.frozen = false;
await wait(900);
check("and its return too", last().problem === null, last().problem);

server.kill();
await wait(500);
server = await startServer();
page = await openPage();
await wait(5000);
check("the plugin comes back after a server restart", last()?.uxp === true, last());

server.kill();
fake.stopped = true;
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
