// Turns [tag, props, ...children] into page elements, changing only what differs so a field keeps its cursor.
const SVG = "http://www.w3.org/2000/svg";

function set(el, was, now) {
  for (const k in was) if (!(k in now)) k.startsWith("on") ? (el[k] = null) : k === "value" ? 0 : el.removeAttribute(k === "class" ? "class" : k);
  for (const k in now) {
    const v = now[k];
    if (k === "key") continue;
    if (k.startsWith("on")) { el[k] = v; continue; }
    if (k === "value") { if (el.value !== v) el.value = v; continue; }
    if (was[k] === v && k in was) continue;
    if (v === false || v == null) el.removeAttribute(k); else el.setAttribute(k, v === true ? "" : v);
  }
}

const isNode = (c) => Array.isArray(c) && typeof c[0] === "string" && (c.length === 1 || c[1] === null || typeof c[1] === "object" && !Array.isArray(c[1]));
const kids = (node) => { const out = []; const walk = (c) => { if (c == null || c === false || c === "") return; if (isNode(c) || !Array.isArray(c)) out.push(c); else c.forEach(walk); }; node.slice(2).forEach(walk); return out; };

function same(el, node) {
  if (!Array.isArray(node)) return el.nodeType === 3;
  return el.nodeType === 1 && el.localName === node[0] && (el.vkey ?? null) === (node[1]?.key ?? null);
}
function make(node, svg) {
  if (!Array.isArray(node)) return document.createTextNode(String(node));
  const inside = svg || node[0] === "svg";
  const el = inside ? document.createElementNS(SVG, node[0]) : document.createElement(node[0]);
  el.vkey = node[1]?.key; el.vprops = {};
  patch(el, node, inside);
  return el;
}
export function patch(el, node, svg = el.namespaceURI === SVG) {
  if (!Array.isArray(node)) { if (el.data !== String(node)) el.data = String(node); return; }
  const props = node[1] || {}, list = kids(node);
  let at = el.firstChild;
  for (const child of list) {
    let hit = at;
    if (!hit || !same(hit, child)) { hit = null; for (let x = at?.nextSibling; x && Array.isArray(child) && child[1]?.key != null; x = x.nextSibling) if (same(x, child)) { hit = x; break; } }
    if (hit) { while (at !== hit) { const next = at.nextSibling; at.remove(); at = next; } patch(hit, child); at = hit.nextSibling; }
    else el.insertBefore(make(child, svg), at);
  }
  while (at) { const next = at.nextSibling; at.remove(); at = next; }
  set(el, el.vprops || {}, props);
  el.vprops = props;
}
