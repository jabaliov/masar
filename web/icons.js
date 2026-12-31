// Line icons on a 24-point grid.
const P = {
  new: "M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M13 3l5 5v3M13 3v5h5M18 14v6M15 17h6",
  open: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  save: "M12 3v11M8 10l4 4 4-4M7 8H5v12h14V8h-2", export: "M12 14V3M8 7l4-4 4 4M7 9H5v12h14V9h-2",
  examples: "M4 4h4v16H4zM8 4h4v16H8zM13 5l4-1 4 15-4 1z", exercises: "M12 3l2.4 1.8 3-.1.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.1L12 21l-2.4-1.4-3 .1-.9-2.9L3.300 15l1-2.800-1-2.800 2.400-1.800.900-2.900 3 .1zM8.500 12l2.500 2.500 4.500-5",
  undo: "M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-4", redo: "M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h4",
  play: "F M7 4l13 8-13 8z", pause: "F M6 4h4v16H6zM14 4h4v16h-4z", back: "F M14 5v14L4 12zM17 5h3v14h-3z", step: "F M10 5v14l10-7zM4 5h3v14H4z", stop: "F M5 5h14v14H5z",
  moon: "M20 14A8.500 8.500 0 0 1 10 4a8.500 8.500 0 1 0 10 10z", sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19",
  about: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.500v.5", lang: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18",
  tip: "M9 18h6M10 21h4M8.500 15a6 6 0 1 1 7 0v0H8.500z", warn: "M12 4L2.500 20h19zM12 10v5M12 17.500v.5", ok: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6", x: "M6 6l12 12M18 6L6 18",
  ready: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 8.500l5.500 3.500-5.500 3.500z", table: "M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14", source: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  declare: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8", set: "M4 4h16v16H4zM8 10h8M8 14h8", input: "M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8", output: "M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5",
  if: "M7 21v-5c0-4 5-4 5-8V3M17 21v-5c0-4-5-4-5-8M4 18l3 3 3-3M14 18l3 3 3-3", while: "M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500", for: "M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3",
  repeat_while: "M7 8v7a4.500 4.500 0 0 0 9 0V4M12.500 7.500L16 4l3.500 3.500", call: "M15 4c-3 0-3.500 2-4 6l-1 6c-.500 3-1.500 4-4 4M7 10h8", comment: "M4 6h3v4H4zM10 6h3v4h-3zM16 8h4M4 14h16M4 18h12", breakpoint: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 9v6M14 9v6",
};
const BY_SYMBOL = { "play.fill": "play", "pause.fill": "pause", "sun.max": "sun", "moon": "moon", "play.circle": "ready", "exclamationmark.triangle": "warn", "shippingbox": "declare", "tablecells": "table", "chevron.left.forwardslash.chevron.right": "source" };
export const nameOf = (symbol, key) => BY_SYMBOL[symbol] || key;
export function icon(name, size = 18) {
  const d = P[name] || "", solid = d.startsWith("F ");
  return ["svg", { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": "true", fill: solid ? "currentColor" : "none", stroke: solid ? "none" : "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, ["path", { d: solid ? d.slice(2) : d }]];
}
