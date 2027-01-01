// Loads the browser build as the page does, and walks through a run, an exercise and an exam.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { imports, local } from "../web/engine.js";

const module = await WebAssembly.compile(await readFile(process.argv[2] || "web/masar.wasm"));
const wanted = WebAssembly.Module.imports(module);
if (wanted.length) console.log("Needs from the page:", wanted);
const { instance } = await WebAssembly.instantiate(module, imports()).then((i) => ({ instance: i }));
const send = local(instance);
let now = 1.8e12, r;
const say = (m) => (r = send({ now: (now += 1000), ...m }));
const flat = (x) => (x && typeof x === "object" ? [x, ...Object.values(x).flatMap(flat)] : []);
const button = (label) => { const hit = flat(r).findLast((x) => x.act != null && [x.label, x.title, x.name].some((s) => s?.includes(label))); assert(hit, `no “${label}” button`); return say({ do: "act", i: hit.act }); };
const field = (label) => { const hit = flat(r).find((x) => x.k === "field" && (x.label + x.hint).includes(label)); assert(hit, `no “${label}” field`); return hit.slot; };

say({ do: "restore", lang: "en", dark: false, who: "", solved: [], sets: [], progress: "", draft: "" });
assert.equal(r.lang, "en");
button("Examples"); button("Factorial");
say({ do: "name", name: "run" });
for (let i = 0; i < 50 && r.play != null; i++) say({ do: "tick" });
say({ do: "answer", text: "5", send: true });
for (let i = 0; i < 200 && r.play != null; i++) say({ do: "tick" });
assert(r.results.lines.some((l) => l.text.includes("120")), "5! is 120");

const exam = { masar: 1, kind: "pack", key: "check", title: "Check", mode: "exam", seconds: 60, questions: [
  { key: "big", title: "Big", task: "Read a number. Show big from {n} up, else small.", type: "fix", numbers: { n: [5, 9] }, tests: [{ input: ["{n}"] }, { input: ["1"] }, { input: ["50"] }],
    answer: [{ declare: "x", type: "integer" }, { input: "x" }, { if: "x >= {n}", then: [{ output: '"big"' }], else: [{ output: '"small"' }] }] },
  { key: "two", title: "Twice", task: "What does it show?", type: "predict", tests: [{}], answer: [{ declare: "x", type: "integer" }, { set: "x", to: "4" }, { output: "x * 2" }] }] };
say({ do: "paste", text: JSON.stringify(exam) });
assert(r.sheet && r.keep?.some((k) => k.to === "set"), "the set was accepted: " + JSON.stringify(r.sheet?.rows.filter((x) => x.k === "bad" || x.k === "soft")));
button("Start");
assert(r.chart.spots.length >= 6, "the question starts from a chart");
button("Submit");
assert(r.player.some((x) => x.text === "Twice"));
say({ do: "type", i: field("console"), text: "8" });
button("Submit");
assert(flat(r.sheet).some((x) => /1 of 2/.test(x.text || "")), "one right answer of two");
const kept = r.keep.find((k) => k.to === "result");
assert(kept && JSON.parse(kept.text).record, "the result is kept");

// The teacher's code: chosen in the editor, and needed to read a student's record.
button("Close"); button("Exercises"); button("Check"); button("Edit");
say({ do: "type", i: field("Teacher’s code"), text: "apple-tree-7" }); button("Save");
button("Start"); button("Submit"); button("Submit");
const locked = r.keep.find((k) => k.to === "result").text, files = [{ name: "a.masar", text: locked }];
assert(!/"record": "7V|beats/.test(locked), "the record is locked");
const marks = (code) => send({ do: "marks", lang: "en", code, files }).students[0];
assert.equal(marks("pear-tree-77").state, "shut");
const film = (from) => send({ do: "film", lang: "en", code: "apple-tree-7", text: locked, answer: 0, from });
assert.equal(film(0).all, film(0).frames.length, "a short film comes in one piece");
const before = performance.now(), opened = marks("apple-tree-7");
assert.equal(opened.state, "open");
assert.equal(opened.answers.length, 2);
console.log(`The code opens a record in ${Math.round(performance.now() - before)} ms.`);
console.log("The browser build works.");
