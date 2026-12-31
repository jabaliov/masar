import { icon, nameOf } from "./icons.js";
import { patch } from "./dom.js";
import { start } from "./engine.js";

const root = document.getElementById("app");
const store = {
  get(k) { try { return localStorage.getItem("masar:" + k); } catch { return null; } },
  put(k, v) { try { v === "" || v == null ? localStorage.removeItem("masar:" + k) : localStorage.setItem("masar:" + k, v); } catch { full = true; } },
  all(prefix) { try { return Object.keys(localStorage).filter((k) => k.startsWith("masar:" + prefix)).sort().map((k) => localStorage.getItem(k)); } catch { return []; } },
};
let engine, r, full = false, drag = null, seen = "", timer = 0, notice = 0, manual = null, folded = false, about = false;

// Talking to Masar.
function send(message) {
  const answer = engine({ now: Date.now(), ...message });
  return answer.then ? answer.then(take) : take(answer);
}
const act = (i) => send({ do: "act", i });

function take(next) {
  const before = r;
  r = next;
  for (const p of r.keep || []) p.to === "drop" ? store.put("set:" + p.name, "") : store.put(p.to === "progress" ? "progress" : p.to + ":" + p.name, p.text);
  if (r.draft != null) store.put("draft", r.draft);
  if (!before || before.lang !== r.lang || before.dark !== r.dark || before.who !== r.who || before.solved.length !== r.solved.length) store.put("prefs", JSON.stringify({ lang: r.lang, dark: r.dark, who: r.who, solved: r.solved }));
  if (!r.editing) folded = false;
  // In a narrow window the panel steps aside for a run.
  if (r.results.lines && !before?.results.lines) folded = !(about = false);
  draw();
  if (r.focus === "field") focusOn(".side input"); else if (r.focus === "answer") focusOn(".ask input");
  else if ((r.sheet || r.ring) && !(before?.sheet || before?.ring)) focusOn(r.ring ? ".ring" : ".sheet input, .sheet .push.main, .sheet button");
  else if ((before?.sheet || before?.ring) && !r.sheet && !r.ring) focusOn(".plane");
  follow();
  clearTimeout(timer);
  if (r.play != null) timer = setTimeout(() => send({ do: "tick" }), Math.max(r.play, 16));
  if (r.notice && r.notice !== before?.notice) { clearTimeout(notice); notice = setTimeout(() => send({ do: "dismiss" }), 5000); }
  if (r.copy) copy(r.copy);
  if (r.read) read();
  if (r.open) choose();
  if (r.file) save(r.file.name, new Blob([r.file.text], { type: "application/octet-stream" }));
  if (r.picture) picture(r.picture);
  if (r.print) print(r.print);
  if (r.visit) window.open(r.visit, "_blank", "noopener");
}
const focusOn = (what) => root.querySelector(what)?.focus({ preventScroll: what === ".plane" });

/** Keeps the shape that is running or selected on screen. */
function follow() {
  const spot = r.chart.spots.find((s) => s.now) || r.chart.spots.find((s) => s.on && s.kind !== "cap");
  const now = spot ? spot.id + ":" + spot.now : "";
  if (now !== seen && spot && !drag) root.querySelector(`.spot[data-id="${spot.id}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  seen = now;
  if (r.results.lines) { const talk = root.querySelector(".out .scroll"); if (talk) talk.scrollTop = talk.scrollHeight; }
  root.querySelector(".code .on")?.scrollIntoView({ block: "nearest" });
}

// What the browser does for it.
async function copy(text) { try { await navigator.clipboard.writeText(text); } catch { manual = { text, title: r.words.copied }; draw(); focusOn(".hand"); root.querySelector(".hand")?.select(); } }
async function read() { try { send({ do: "paste", text: await navigator.clipboard.readText() }); } catch { manual = { text: "", title: r.words.paste, paste: true }; draw(); focusOn(".hand"); } }
function save(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function choose() {
  const pick = document.createElement("input");
  pick.type = "file"; pick.accept = ".fprg,.masar";
  pick.onchange = () => pick.files[0] && take_file(pick.files[0]);
  pick.click();
}
const take_file = async (f) => { if (f.size < 5e6) send({ do: "file", name: f.name.toLowerCase(), text: await f.text() }); };
function picture({ name, svg }) {
  const image = new Image(), url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  image.onload = () => {
    const c = document.createElement("canvas"), k = Math.min(2, 8000 / Math.max(image.width, image.height));
    c.width = image.width * k; c.height = image.height * k;
    c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob((b) => save(name + ".png", b));
  };
  image.src = url;
}
function print(pages) {
  document.querySelector(".pages")?.remove();
  const box = document.createElement("div");
  box.className = "pages";
  for (const p of pages) { const page = document.createElement("section"); page.append(document.importNode(new DOMParser().parseFromString(p, "image/svg+xml").documentElement, true)); box.append(page); }
  document.body.append(box);
  window.print();
}

// Drawing. Every node is [tag, properties, ...children].
const push = (p, more = "") => ["button", { class: `push ${p.weight} ${more}`, onclick: () => act(p.act) }, p.label];
const arabic = (s) => /[\u0600-\u06ff]/.test(s);
const field = (f) => ["label", { class: "field", key: f.key }, f.label && ["span", null, f.label],
  ["input", { value: f.value, placeholder: f.hint, class: `${f.code ? "code" : ""} ${f.bad ? "bad" : ""} ${arabic(f.value) || !f.value ? "arabic" : ""}`, "aria-label": f.label || f.hint, autocomplete: "off", autocapitalize: "off", spellcheck: "false", dir: f.code ? "ltr" : "auto",
    oninput: (e) => send({ do: "type", i: f.slot, text: e.target.value }) }]];
const pick = (p) => ["div", { class: "pick" }, p.label && ["span", null, p.label],
  ["div", { class: p.names.length > 5 ? "tray many" : "tray", role: "radiogroup", "aria-label": p.label || null }, p.names.map((n, i) => ["button", { role: "radio", "aria-checked": String(i === p.on), onclick: () => act(p.acts[i]) }, n])]];

function row(p, i) {
  const key = p.key || p.k + i;
  switch (p.k) {
    case "head": return ["div", { class: "head", key }, ["h2", null, p.text], p.side && ["span", { class: p.hot ? "far hot" : "far" }, p.side]];
    case "text": return ["p", { key }, p.text];
    case "soft": return ["p", { class: "soft", key }, p.text];
    case "title": return ["h3", { class: "sub", key }, p.text];
    case "tip": return ["p", { class: "tip", key }, icon("tip", 16), ["span", null, p.text]];
    case "bad": return ["p", { class: "box bad", key, role: "status" }, icon("warn", 16), ["span", null, p.text]];
    case "good": return ["p", { class: "box good", key, role: "status" }, icon("ok", 16), ["span", null, p.text]];
    case "line": return ["hr", { key }];
    case "field": return field(p);
    case "pair": return ["div", { class: "pair", key: p.a.key }, field(p.a), field(p.b), p.act != null && ["button", { class: "push plain", "aria-label": r.words.remove, onclick: () => act(p.act) }, "−"]];
    case "buttons": return ["div", { class: "line", key }, p.list.map((b) => push(b))];
    case "half": return ["div", { class: "half", key }, p.list.map((b) => push(b))];
    case "wide": return ["div", { key }, push(p.press, "wide")];
    case "switch": return ["button", { class: "switch", key, role: "switch", "aria-checked": String(p.on), onclick: () => act(p.act) }, ["span", null, p.label], ["i", null]];
    case "pick": return ["div", { key }, pick(p)];
    case "card": return ["button", { class: "card", key, onclick: () => act(p.act) }, ["b", null, p.title], ["span", null, p.text], p.done && icon("ok", 16)];
    case "shape": return ["div", { class: "head kind-" + p.kind, key }, icon(p.kind), ["h2", null, p.text]];
    case "palette": return ["div", { class: "palette", key }, p.list.map((k) => ["button", { class: "kind-" + k.kind, onclick: () => act(k.act) }, icon(k.kind), ["span", null, ["b", null, k.label], ["small", null, k.help]]])];
    case "code": return ["div", { class: "field", key }, ["span", null, p.label], ["div", { class: "snip", dir: p.ltr ? "ltr" : null }, p.lines.join("\n")]];
  }
}
const rows = (list) => ["div", { class: "rows" }, list.map(row)];

function body(s) {
  const { x, y, w, h } = s, e = h * 0.28, at = (list) => ["polygon", { class: "body", points: list.map((p) => (x + p[0]) + "," + (y + p[1])).join(" ") }];
  switch (s.kind) {
    case "cap": return ["rect", { class: "body", x, y, width: w, height: h, rx: h / 2 }];
    case "if": return at([[w / 2, 1.5], [w - 1.5, h / 2], [w / 2, h - 1.5], [1.5, h / 2]]);
    case "while": case "for": case "repeat_while": return at([[e, 1.5], [w - e, 1.5], [w - 1.5, h / 2], [w - e, h - 1.5], [e, h - 1.5], [1.5, h / 2]]);
    case "input": case "output": return at([[e, 1.5], [w - 1.5, 1.5], [w - e, h - 1.5], [1.5, h - 1.5]]);
    case "call": return [["rect", { class: "body", x, y, width: w, height: h, rx: 7 }], ["path", { class: "bar2", d: `M${x + 8} ${y}v${h}M${x + w - 8} ${y}v${h}` }]];
    default: return ["rect", { class: "body", x, y, width: w, height: h, rx: 7 }];
  }
}
function spot(s, i) {
  const cx = s.x + s.w / 2, cy = s.y + s.h / 2, empty = !s.text.trim(), text = empty ? r.words.fill : s.text;
  const kind = `spot ${s.kind === "cap" ? "cap" : "kind-" + s.kind} ${s.on ? "on" : ""} ${s.now ? "now" : ""} ${s.bad ? "bad" : ""} ${s.lifted ? "lifted" : ""}`;
  return ["g", { class: kind, key: "s" + (s.id || "c" + i), "data-id": s.id, "data-act": s.act, role: "button", "aria-label": `${s.caption} ${s.text}` }, body(s),
    s.kind === "cap" ? ["text", { class: "txt", x: cx, y: cy + 4.5 }, s.text]
      : s.kind === "breakpoint" ? ["text", { class: "cap2", x: cx, y: cy + 4 }, s.caption]
        : [["text", { class: "cap2", x: cx, y: cy - 6 }, s.caption], ["text", { class: `txt ${empty ? "empty" : s.kind === "comment" || arabic(text) ? "" : "mono"}`, x: cx, y: cy + 12, direction: s.kind === "comment" ? null : "ltr" }, text]]];
}
function scale() { const room = (root.querySelector(".chart")?.clientWidth || innerWidth) - 2; return Math.max(Math.min(r.zoom, room / r.chart.w), Math.min(r.zoom, 0.55)); }
function chart() {
  const c = r.chart, z = scale();
  return ["svg", { class: "plane", dir: "ltr", width: c.w * z, height: c.h * z, viewBox: `0 0 ${c.w} ${c.h}`, preserveAspectRatio: "xMidYMin meet", tabindex: 0, role: "application", "aria-label": r.words.chart },
    ["path", { class: "wire", d: c.wires.map((w) => `M${w[0]} ${w[1]}L${w[2]} ${w[3]}`).join("") }],
    ["path", { class: "tipoff", d: c.wires.filter((w) => w[4]).map(([a, b, x, y]) => { const dx = Math.sign(x - a), dy = Math.sign(y - b), mx = x - dx * 9, my = y - dy * 9; return `M${x} ${y}L${mx - dy * 5} ${my + dx * 5}L${mx + dy * 5} ${my - dx * 5}Z`; }).join("") }],
    c.tags.map((t) => ["text", { class: "tag", x: t.x + 17, y: t.y + 13 }, t.text]), c.spots.map(spot),
    c.plus.map((p) => ["g", { class: `plus ${p.on ? "on" : ""} ${p.on && drag?.moved ? "aim" : ""}`, "data-act": p.act, "data-ring": p.ring ? "1" : null, role: "button", "aria-label": r.words.add }, ["circle", { class: "reach", cx: p.x, cy: p.y, r: 18 }], ["circle", { cx: p.x, cy: p.y, r: 10 }], ["path", { d: `M${p.x - 4.4} ${p.y}h8.8M${p.x} ${p.y - 4.4}v8.8` }]])];
}

function results() {
  const o = r.results;
  const top = ["div", { class: "top" }, pick(o.tabs), o.pace && ["div", { class: "speed" }, o.speed, pick(o.pace)], o.langs && pick(o.langs), o.copy && push(o.copy)];
  if (o.blank) return [top, ["div", { class: "blank" }, icon(nameOf(o.blank[0]), 34), ["b", null, o.blank[1]], ["p", null, o.blank[2]]]];
  if (o.lines) return [top, ["div", { class: "scroll", key: "talk" }, ["div", { class: "talk", "aria-live": "polite" }, o.lines.map((l) => ["p", { class: l.mine ? "mine" : "", dir: "auto" }, l.text]), o.end && ["p", { class: "soft" }, o.end], o.bad && row({ k: "bad", text: o.bad }, 0)]],
    o.ask && ["form", { class: "ask", onsubmit: (e) => { e.preventDefault(); send({ do: "answer", text: e.target.elements.answer.value, send: true }); } }, o.ask.bad && row({ k: "bad", text: o.ask.bad }, 0),
      ["div", null, ["label", { class: "field" }, ["input", { name: "answer", value: o.ask.value, placeholder: o.ask.hint, "aria-label": o.ask.hint, autocomplete: "off", dir: "auto", oninput: (e) => send({ do: "answer", text: e.target.value }) }]], ["button", { class: "push main" }, o.ask.send]]]];
  if (o.frames) return [top, ["div", { class: "scroll", key: "vals" }, o.frames.map((f) => ["div", { class: "frame" }, ["h3", { class: "sub" }, f.name], f.vars.map((v) => ["div", { class: v.hot ? "var hot" : "var" },
    ["div", null, ["code", null, v.name], ["small", null, v.type], v.value != null && ["output", { class: v.unset ? "none" : "", dir: "auto" }, v.value]], v.items && ["div", { class: "cells" }, v.items.map((x, i) => ["span", null, ["small", null, String(i)], x])]])])]];
  if (o.rows) return [top, ["div", { class: "scroll", key: "trace" }, ["table", { class: "trace" }, ["thead", null, ["tr", null, ["th", null, o.step], o.cols.map((c) => ["th", null, c])]], ["tbody", null, o.rows.map((x) => ["tr", { class: x.on ? "on" : "", onclick: () => act(x.act) }, ["td", null, String(x.step)], x.cells.map((c, i) => ["td", { class: x.hot[i] ? "hot" : "" }, c || "–"])])]], o.note && ["p", { class: "soft" }, o.note]]];
  return [top, ["div", { class: "scroll", key: "code" }, ["div", { class: o.ltr ? "code ltr" : "code" }, o.code.map((l) => ["div", { class: l.on ? "on" : "", "data-act": l.act ?? null, onclick: l.act != null ? () => act(l.act) : null }, l.text])]]];
}

function ring() {
  const g = r.ring, spot = root.querySelector('.plus[data-ring] circle')?.getBoundingClientRect(), k = Math.min(1, (Math.min(innerWidth, innerHeight) - 12) / 396), half = 198 * k + 6;
  const hold = (v, max) => Math.min(Math.max(v, half), Math.max(max - half, half));
  const x = hold(spot ? spot.x + spot.width / 2 : innerWidth / 2, innerWidth), y = hold(spot ? spot.y + spot.height / 2 : innerHeight / 2, innerHeight), n = g.kinds.length, lit = g.kinds[g.spin];
  return ["div", { class: "veil", key: "ring", style: "background:#0003", onclick: (e) => e.target.classList.contains("veil") && act(g.close) },
    ["div", { class: "ring", role: "menu", tabindex: -1, style: `left:${x}px;top:${y}px;transform:translate(-50%,-50%) scale(${k})` },
      g.kinds.map((q, i) => { const t = Math.PI * 2 * i / n; return ["button", { class: `kind-${q.kind} ${i === g.spin ? "on" : ""}`, role: "menuitem", tabindex: -1, "aria-label": `${q.label}: ${q.help}`, style: `left:${198 + 148 * Math.sin(t)}px;top:${198 - 148 * Math.cos(t)}px`, onclick: () => act(q.act) }, ["i", null, icon(q.kind)], ["span", null, q.label]]; }),
      ["div", { class: "core", dir: r.lang === "ar" ? "rtl" : "ltr" }, ["b", null, lit.label], ["span", null, lit.help], g.spin < 9 && ["span", null, `${g.press} ${g.spin + 1}`], g.paste && push(g.paste)]]];
}
function sheet(s) {
  const cut = s.rows.length - s.foot;
  return ["div", { class: "veil", key: "sheet", onclick: (e) => e.target.classList.contains("veil") && act(s.close) },
    ["div", { class: "sheet", role: "dialog", "aria-modal": "true", style: `max-width:${s.wide}px` }, rows(s.rows.slice(0, cut)), ["div", { class: "rows" }, s.rows.slice(cut).map((p, i) => row(p, cut + i))]]];
}
function byHand() {
  const done = () => { const m = manual, text = root.querySelector(".hand").value; manual = null; draw(); if (m.paste && text) send({ do: "paste", text }); };
  return ["div", { class: "veil", key: "hand" }, ["div", { class: "sheet", role: "dialog", "aria-modal": "true", style: "max-width:460px" }, ["div", { class: "rows" }, ["div", { class: "head" }, ["h2", null, manual.title]], ["textarea", { class: "hand", value: manual.text, "aria-label": manual.title }], ["button", { class: "push main wide", onclick: done }, r.words.done]]]];
}

function draw() {
  const page = document.documentElement;
  page.lang = r.lang; page.dir = r.lang === "ar" ? "rtl" : "ltr"; page.toggleAttribute("data-dark", r.dark);
  document.title = r.title ? `${r.title} - ${r.home}` : r.home;
  const open = about || r.editing && !folded;
  patch(root, ["div", null,
    ["div", { class: "page", inert: !!(r.sheet || manual) },
      ["header", { class: "bar" }, r.tools.map((g) => ["div", null, g.map((t) => ["button", { class: "tool " + t.tint, key: t.key, disabled: !t.on, onclick: () => act(t.act) }, icon(nameOf(t.symbol, t.key), 20), ["span", null, t.label]])])],
      ["aside", { class: open ? "side open" : "side" }, ["button", { class: "shut", "aria-label": r.words.close, onclick: () => { folded = true; about = false; draw(); } }, icon("x", 16)], rows(r.side)],
      ["main", { class: "mid" },
        ["nav", { class: "tabs" }, ["div", { class: "names" }, r.tabs.map((t) => ["button", { class: `tab ${t.on ? "on" : ""} ${t.bad ? "bad" : ""}`, "aria-current": t.on ? "true" : null, onclick: () => act(t.act) }, t.name])], push({ ...r.add, weight: "quiet" }),
          ["button", { class: "push plain", "aria-label": r.words.zoomOut, onclick: () => act(r.zoomActs[0]) }, "−"], ["button", { class: "push plain", "aria-label": r.words.zoomIn, onclick: () => act(r.zoomActs[1]) }, "+"]],
        r.player && ["section", { class: "player", key: "player" }, rows(r.player)],
        ["div", { class: "chart", key: "chart" }, chart()],
        r.story && ["p", { class: "story", key: "story" }, icon("tip"), ["span", null, r.story]]],
      ["section", { class: "out" }, results()]],
    r.ring && ring(), r.sheet && sheet(r.sheet), manual && byHand(),
    drag?.moved && ["div", { class: "ghost", key: "ghost", style: `left:${drag.x + 12}px;top:${drag.y + 12}px` }, drag.caption],
    r.notice && ["button", { class: "toast", key: "toast", role: "status", onclick: () => send({ do: "dismiss" }) }, r.notice]]);
}

// Pressing and dragging shapes. A finger scrolls unless it rests on a shape first.
function chartPoint(e) { const b = root.querySelector(".plane").getBoundingClientRect(), z = b.width / r.chart.w; return [(e.clientX - b.x) / z, (e.clientY - b.y) / z]; }
root.addEventListener("pointerdown", (e) => {
  if (e.button || !e.target.closest(".chart")) return;
  const hit = e.target.closest("[data-act]"), id = Number(e.target.closest(".spot")?.dataset.id || 0);
  drag = { id, act: hit ? Number(hit.dataset.act) : null, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, ready: e.pointerType !== "touch", moved: false, shift: e.shiftKey, caption: r.chart.spots.find((s) => s.id === id)?.caption || "" };
  if (!drag.ready && id) drag.hold = setTimeout(() => { if (drag) { drag.ready = true; navigator.vibrate?.(10); } }, 350);
});
root.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const far = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8;
  if (!drag.ready) { if (far) { clearTimeout(drag.hold); drag = null; } return; }
  if (!drag.id || !far && !drag.moved) return;
  Object.assign(drag, { moved: true, x: e.clientX, y: e.clientY });
  const [x, y] = chartPoint(e);
  send({ do: "carry", id: drag.id, x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) });
});
addEventListener("touchmove", (e) => { if (drag?.moved || drag?.ready && drag.hold) e.preventDefault(); }, { passive: false });
addEventListener("pointerup", (e) => {
  if (!drag) return;
  const d = drag; drag = null; clearTimeout(d.hold);
  if (d.moved) return send({ do: "drop" });
  if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8) return;
  if (d.id && d.shift) return send({ do: "extend", id: d.id });
  folded = false;
  about = !!e.target.closest(".spot.cap");
  act(d.act ?? r.chart.back);
});
addEventListener("pointercancel", () => { if (!drag) return; const d = drag; drag = null; clearTimeout(d.hold); if (d.moved) send({ do: "letgo" }); });
root.addEventListener("dblclick", (e) => { if (e.target.closest(".spot")) focusOn(".side input"); });

const KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " ", "+", "=", "Backspace", "Delete", "Escape"];
addEventListener("keydown", (e) => {
  if (!r || e.isComposing) return;
  const cmd = e.metaKey || e.ctrlKey, el = document.activeElement, typing = el && (el.localName === "input" || el.localName === "textarea");
  const say = (key) => { e.preventDefault(); send({ do: "key", key, shift: e.shiftKey, alt: e.altKey, cmd }); };
  if (manual) { if (e.key === "Escape") { manual = null; draw(); } return; }
  if (r.sheet) {
    if (e.key === "Escape") return say("Escape");
    if (e.key === "Tab" || !typing && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      const all = [...root.querySelectorAll(".sheet button, .sheet input")], back = e.key === "Tab" ? e.shiftKey : e.key === "ArrowUp";
      e.preventDefault(); all[(all.indexOf(el) + (back ? -1 : 1) + all.length) % all.length]?.focus();
    }
    return;
  }
  if (r.ring) { if (!cmd || e.key.toLowerCase() === "v") say(e.key.toLowerCase() === "v" ? "v" : e.key); return; }
  if (typing) { if (el.closest(".ask")) return; if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); focusOn(".plane"); } else if (cmd && e.key.toLowerCase() === "s") say("s"); return; }
  if (cmd) { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if ("zycxvads/".includes(k) || k === "Enter") { if (k === "c" && String(getSelection())) return; say(k); } return; }
  if (!KEYS.includes(e.key) || el && el !== document.body && !el.closest(".chart")) return;
  say(e.key);
});

addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files[0]) take_file(e.dataTransfer.files[0]); });
addEventListener("resize", () => r && draw());
addEventListener("blur", () => r && send({ do: "away", on: true }));
addEventListener("focus", () => r && send({ do: "away", on: false }));
addEventListener("beforeunload", (e) => { if (r?.stay) e.preventDefault(); });
addEventListener("afterprint", () => document.querySelector(".pages")?.remove());
setInterval(() => { if (r?.clock) send({ do: "clock" }); }, 1000);

try {
  engine = await start();
  const kept = JSON.parse(store.get("prefs") || "null") || { lang: navigator.language.startsWith("ar") ? "ar" : "en", dark: matchMedia("(prefers-color-scheme: dark)").matches, who: "", solved: [] };
  root.textContent = "";
  await send({ do: "restore", ...kept, sets: store.all("set:"), progress: store.get("progress") || "", draft: store.get("draft") || "" });
  requestAnimationFrame(draw);
} catch (error) {
  console.error(error);
  root.innerHTML = '<p class="wait">Masar couldn’t start. Try an up-to-date browser.<br>تعذر تشغيل مسار. جرّب متصفحاً حديثاً.</p>';
}
