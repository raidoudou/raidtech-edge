// Prototype plugin: connects to the server on the PC, applies what the Xeneon asks and reports Photoshop's state.
const { action, core } = require("photoshop");
const URL_ = "ws://localhost:47835/plugin";
const EVENTS = ["select", "set", "make", "delete", "move", "show", "hide", "open", "close", "save", "undoEvent", "historyStateChanged"];

let ws = null;
let delay = 1000;
let tries = 0;
let busy = false; // one state read at a time
let sent = "";
const started = Date.now();

const send = (message) => ws && ws.readyState === 1 && ws.send(JSON.stringify(message));
const status = (text) => {
  const p = document.querySelector("#status");
  if (p) p.textContent = text;
};

async function report(force) {
  if (busy || !ws || ws.readyState !== 1) return;
  busy = true;
  try {
    const state = await Commands.state();
    const text = JSON.stringify(state);
    if (force || text !== sent) {
      sent = text;
      send({ t: "state", state });
    }
  } catch (e) {
    send({ t: "log", text: `state: ${e.message || e}` });
  } finally {
    busy = false;
  }
}

async function apply({ id, key, value }) {
  const from = performance.now();
  let error;
  try {
    if (!Object.prototype.hasOwnProperty.call(Commands.run, key)) throw new Error("unknown command");
    await core.executeAsModal(() => Commands.run[key](value), { commandName: "EdgeBrush", timeOut: 0.5 });
  } catch (e) {
    error = e && e.number === 9 ? "Photoshop is busy" : String((e && e.message) || e);
  }
  send({ t: "done", id, error, ms: performance.now() - from });
  report(true); // our own changes send no event
}

// One socket at a time, tried again for as long as Photoshop runs: the server may start later, and an installed plugin
// can be refused at a cold start.
function connect() {
  tries++;
  let over = false;
  const again = () => {
    if (over) return;
    over = true;
    ws = null;
    status("Not connected, trying again");
    setTimeout(connect, delay);
    delay = Math.min(delay * 1.5, 5000);
  };
  try {
    ws = new WebSocket(URL_);
  } catch (e) {
    return again();
  }
  ws.onopen = () => {
    delay = 1000;
    status("Connected");
    const { host, versions } = require("uxp");
    send({ t: "hello", photoshop: host.version, uxp: versions.uxp, tries, afterMs: Date.now() - started });
    report(true);
  };
  ws.onmessage = (e) => {
    const message = JSON.parse(e.data);
    if (message.t === "run") apply(message);
  };
  ws.onclose = again;
  ws.onerror = again;
}

// Which events Photoshop really sends is one of the questions: each one is logged by name.
action.addNotificationListener(EVENTS, (name) => {
  send({ t: "event", name });
  report();
});
setInterval(() => {
  send({ t: "beat" }); // stops when a dialog freezes the plugin
  report();
}, 250);
connect();
