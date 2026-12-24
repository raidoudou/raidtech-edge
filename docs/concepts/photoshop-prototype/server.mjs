// Prototype server: sits between the page on the Xeneon and Photoshop, and times everything.
//   node server.mjs            the page only, at http://localhost:47835
//   node server.mjs --screen   also opens the page on the Xeneon, in the hub's own kind of window (no focus taken)
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 47835); // the plugin's manifest names 47835
const KEYS = new Set(["size", "hardness", "opacity", "flow", "color", "layerOpacity", "undo", "redo", "brushTool"]);
const ONCE = new Set(["undo", "redo", "brushTool"]); // each tap counts; for the others only the latest value does
const PATIENCE = 2500; // no answer after this long: Photoshop is busy

const { WebSocketServer } = loadWs();
const results = path.join(here, "results");
const session = path.join(results, `${new Date().toISOString().replace(/[:.]/g, "-")}.jsonl`);
const pages = new Set();
const clients = { uxp: undefined, com: undefined };
let chosen; // "uxp" | "com": undefined follows what is connected, the plugin first
let state = null;
let problem = null;
let flight = null; // the one request Photoshop is working on
let queue = [];
let nextId = 1;
let beat = 0;

function loadWs() {
  // ws comes from the hub. A git worktree without node_modules finds the main checkout's by walking up.
  for (let dir = here; dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const hub = path.join(dir, "apps", "hub", "package.json");
    if (fs.existsSync(path.join(path.dirname(hub), "node_modules", "ws"))) return createRequire(hub)("ws");
  }
  throw new Error("ws not found: run pnpm install at the root of the repository");
}

function record(entry) {
  fs.mkdirSync(results, { recursive: true });
  fs.appendFileSync(session, `${JSON.stringify({ at: Date.now(), ...entry })}\n`);
}
const log = (text) => {
  console.log(text);
  record({ t: "log", text });
  tell({ t: "log", text });
};
const tell = (message) => {
  for (const p of pages) p.send(JSON.stringify(message));
};
const link = () => {
  if (chosen) return clients[chosen] ? chosen : undefined;
  return clients.uxp ? "uxp" : clients.com ? "com" : undefined;
};
const tellAll = () =>
  tell({ t: "state", state, problem, link: link() ?? null, chosen: chosen ?? null, uxp: !!clients.uxp, com: !!clients.com });

function ask(key, value, meta = {}) {
  if (!ONCE.has(key)) queue = queue.filter((q) => q.key !== key);
  queue.push({ id: nextId++, key, value, ...meta });
  next();
}

function next() {
  if (flight || !queue.length) return;
  const via = link();
  if (!via) return void (queue = []);
  flight = { ...queue.shift(), via, sentAt: performance.now() };
  flight.timer = setTimeout(() => {
    problem = "Photoshop is busy";
    queue = []; // nothing old is applied when Photoshop comes back
    tellAll();
  }, PATIENCE);
  clients[via].run({ id: flight.id, key: flight.key, value: flight.value });
}

function done(via, { id, error, ms }) {
  if (!flight || flight.via !== via || flight.id !== id) return;
  clearTimeout(flight.timer);
  const { key, value, touch, page } = flight;
  const total = performance.now() - flight.sentAt;
  flight = null;
  if (key !== "state") {
    problem = error ?? null;
    record({ t: "change", via, key, value, error, photoshopMs: ms, roundTripMs: total });
    page?.send(JSON.stringify({ t: "done", key, touch, error, photoshopMs: ms, via }));
  } else problem = error ?? null;
  tellAll();
  next();
}

function drop(via) {
  clients[via] = undefined;
  if (flight?.via === via) {
    clearTimeout(flight.timer);
    flight = null;
  }
  queue = [];
  if (!link()) state = null;
  log(`${via}: disconnected`);
  tellAll();
}

const file = { "/": "page.html" };
const server = http.createServer((req, res) => {
  const name = file[new URL(req.url, "http://localhost").pathname];
  if (!name) return void res.writeHead(404).end();
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(fs.readFileSync(path.join(here, name)));
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });
server.on("upgrade", (req, socket, head) => {
  const origin = req.headers.origin;
  const plugin = req.url === "/plugin";
  // A web page always sends its http(s) address: it may be ours for the page, never one for the plugin.
  const ok = plugin ? !/^https?:/i.test(origin ?? "") : origin === `http://localhost:${PORT}`;
  if (plugin) log(`uxp: connection, Origin ${origin === undefined ? "absent" : JSON.stringify(origin)}${ok ? "" : ", refused"}`);
  if (!ok) return void socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
  wss.handleUpgrade(req, socket, head, (ws) => (plugin ? joinPlugin(ws) : joinPage(ws)));
});

function joinPlugin(ws) {
  const me = { run: (m) => ws.send(JSON.stringify({ t: "run", ...m })) };
  clients.uxp = me;
  beat = Date.now();
  ws.on("message", (raw) => {
    const m = JSON.parse(String(raw));
    beat = Date.now();
    if (m.t === "done") done("uxp", m);
    else if (m.t === "hello") log(`uxp: Photoshop ${m.photoshop}, UXP ${m.uxp}, connected at try ${m.tries} after ${m.afterMs} ms`);
    else if (m.t === "log") log(`uxp: ${m.text}`);
    else if (m.t === "event") {
      record(m);
      tell(m);
    } else if (m.t === "state" && link() === "uxp") {
      state = m.state;
      tellAll();
    }
  });
  ws.on("close", () => clients.uxp === me && drop("uxp"));
  ws.on("error", () => {});
  tellAll();
}

function joinPage(ws) {
  pages.add(ws);
  ws.on("close", () => pages.delete(ws));
  ws.on("error", () => {});
  ws.on("message", (raw) => {
    const m = JSON.parse(String(raw));
    if (m.t === "set" && KEYS.has(m.key)) ask(m.key, m.value, { touch: m.touch, page: ws });
    else if (m.t === "felt") record({ t: "felt", key: m.key, via: m.via, ms: m.ms });
    else if (m.t === "verdict") record({ t: "verdict", test: String(m.test).slice(0, 80), ok: m.ok, via: link() ?? null });
    else if (m.t === "link" && ["uxp", "com"].includes(m.link)) {
      chosen = m.link;
      queue = [];
      log(`link: ${m.link}`);
      tellAll();
    } else if (m.t === "quit") stop();
  });
  tellAll();
}

// ---------- The connection without a plugin ----------

const powershell = (script, args) =>
  spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, ...args], {
    windowsHide: true,
    stdio: ["pipe", "pipe", "inherit"],
  });
function lines(child, each) {
  let rest = "";
  child.stdout.setEncoding("utf8").on("data", (d) => {
    const parts = (rest + d).split(/\r?\n/);
    rest = parts.pop();
    parts.filter(Boolean).forEach(each);
  });
}

const com = process.env.NO_COM ? undefined : powershell(path.join(here, "com.ps1"), []);
const words = (s) => (s === null || s === undefined ? s : decodeURIComponent(s));
if (com) {
  com.on("exit", () => clients.com && drop("com"));
  const me = { run: (m) => com.stdin.write(`${JSON.stringify(m)}\n`) };
  lines(com, (line) => {
    const m = JSON.parse(line);
    if (m.t === "hello") return log(`com: Photoshop ${m.photoshop}`);
    if (m.t !== "done") return;
    if (m.error === "Photoshop is closed") {
      if (clients.com) drop("com");
      return;
    }
    if (!clients.com) {
      clients.com = me;
      tellAll();
    }
    if (m.state && link() === "com") {
      const s = JSON.parse(m.state);
      for (const o of [s, s.layer, s.history]) if (o) for (const k of ["tool", "color", "doc", "name"]) if (k in o) o[k] = words(o[k]);
      state = s;
    }
    done("com", m);
  });
  // Looks for Photoshop, then reads it once a second: each read costs it about 0.1 s, too much to do more often.
  setInterval(() => {
    if (!clients.com) me.run({ id: 0, key: "state" });
    else if (link() === "com" && !flight && !queue.length) ask("state");
  }, 1000);
}

setInterval(() => {
  if (link() !== "uxp") return;
  const silent = Date.now() - beat > 1500;
  if (silent !== (problem === "Photoshop does not answer")) {
    problem = silent ? "Photoshop does not answer" : null;
    log(silent ? "uxp: silent (dialog open?)" : "uxp: answers again");
    tellAll();
  }
}, 500);

// ---------- The window on the Xeneon ----------

let screen;
function openScreen() {
  const root = path.resolve(here, "..", "..", "..");
  const data = path.join(os.tmpdir(), "edgebrush-prototype-webview");
  screen = powershell(path.join(root, "apps", "hub", "src", "screen", "screen.ps1"), ["-Url", `http://localhost:${PORT}/`, "-Data", data]);
  lines(screen, (l) => log(`screen: ${l}`));
}

function stop() {
  screen?.stdin.end();
  com?.stdin.end();
  setTimeout(() => process.exit(0), 300);
}
process.on("SIGINT", stop);

server.listen(PORT, "localhost", () => {
  log(`http://localhost:${PORT}  results: ${session}`);
  if (process.argv.includes("--screen")) openScreen();
});
