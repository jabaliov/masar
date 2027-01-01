// The teacher's page. Files are read here and go nowhere: nothing is uploaded, and nothing is kept after the page closes.
import { icon, nameOf } from "./icons.js";
import { patch } from "./dom.js";
import { start } from "./engine.js";

const root = document.getElementById("app");
const prefs = (() => { try { return JSON.parse(localStorage.getItem("masar:prefs")) || {}; } catch { return {}; } })();
let lang = prefs.lang || (navigator.language.startsWith("ar") ? "ar" : "en"), dark = prefs.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
let engine, files = [], code = "", typed = "", on = 0, r = { students: [], refused: [], shut: 0 }, busy = false, skipped = "", film = null;

const ar = () => lang === "ar", say = (a, e) => (ar() ? a : e);
const when = (ms) => new Intl.DateTimeFormat(ar() ? "ar-u-ca-gregory-nu-latn" : "en", { dateStyle: "medium", timeStyle: "short" }).format(ms);

/** Asks Masar to read every file again. Opening with a code takes a moment, so the page shows that first. */
async function read() {
  shutFilm(); busy = true; draw();
  await new Promise((done) => setTimeout(done, 30));
  const was = r.students[on];
  try {
    r = await engine({ do: "marks", lang, code, files });
    r.students.sort((a, b) => a.student.localeCompare(b.student, lang) || a.ended - b.ended);
    const same = was ? r.students.findIndex((s) => s.ended === was.ended && s.student === was.student) : -1;
    on = Math.max(same, 0);
  } catch (error) { console.error(error); skipped = say("تعذرت قراءة الملفات. حدّث الصفحة وجرّب من جديد.", "The files couldn’t be read. Reload the page and try again."); files = []; engine = await start(); }
  busy = false; draw();
}
async function take(list) {
  skipped = "";
  for (const f of list) {
    if (f.size > 5e6) { skipped = say(`تجاوزنا «${f.name}» لأنه كبير جداً.`, `“${f.name}” was skipped because it’s too large.`); continue; }
    const text = await f.text();
    if (!files.some((x) => x.text === text)) files.push({ name: f.name, text });
  }
  if (files.length) await read(); else draw();
}
function choose() {
  const pick = document.createElement("input");
  pick.type = "file"; pick.accept = ".masar"; pick.multiple = true;
  pick.onchange = () => take([...pick.files]);
  pick.click();
}
const clear = () => { shutFilm(); files = []; code = typed = skipped = ""; on = 0; r = { students: [], refused: [], shut: 0 }; draw(); };

const box = (kind, text) => ["p", { class: "box " + kind, role: "status" }, icon(kind === "good" ? "ok" : kind === "bad" ? "warn" : "tip", 16), ["span", null, text]];
const asks = (list) => list.length > 0 && ["div", { class: "asks" }, ["h4", null, say("يستحق أن تسأله عنه", "Worth asking about")], ["ul", null, list.map((t) => ["li", null, t])]];

/** Stops the film and forgets it. */
function shutFilm() { clearTimeout(film?.timer); film = null; }

/** Loads how one answer's chart was built, a piece at a time, and plays it. */
async function openFilm(s, i) {
  shutFilm();
  const mine = film = { i, steps: [], at: 0, playing: false, speed: 1, timer: 0, bad: false }, frames = [];
  draw();
  let beats = [];
  try {
    for (let all = 1; frames.length < all;) {
      await new Promise((done) => setTimeout(done, 20));
      const part = await engine({ do: "film", lang, code, text: files[s.file].text, answer: i, from: frames.length });
      if (film !== mine) return;
      if (!part.frames.length) break;
      all = part.all; frames.push(...part.frames);
      if (part.beats.length) beats = part.beats;
    }
  } catch (error) { console.error(error); frames.length = 0; }
  if (film !== mine) return;
  const edits = beats.filter((b) => b.tone === "edit" || b.tone === "burst");
  const last = frames.length - 1;
  mine.steps = [
    ...frames.map((f, n) => { const b = edits.findLast((x) => x.at <= f.at); return { ...f, n, tone: n && b ? b.tone : "", text: !n ? say("البداية", "The start") : b?.text || say("تغيّر المخطط", "The chart changed") }; }),
    ...beats.filter((b) => !edits.includes(b)).map((b) => ({ ...b, n: Math.max(frames.findLastIndex((f) => f.at <= b.at), 0) })),
  ].sort((a, b) => a.at - b.at || a.n - b.n);
  mine.bad = last < 0;
  mine.frames = frames;
  if (!mine.bad) play(); else draw();
}
/** Waiting is shortened: a step stays up for its real length, but never longer than two seconds. */
function queue() {
  const f = film; clearTimeout(f.timer);
  if (!f.playing) return;
  if (f.at >= f.steps.length - 1) { f.playing = false; return; }
  const gap = Math.min(Math.max(f.steps[f.at + 1].at - f.steps[f.at].at, 700), 2000);
  f.timer = setTimeout(() => { if (film === f) { f.at++; queue(); show(); } }, gap / f.speed);
}
function play() { if (film.at >= film.steps.length - 1) film.at = 0; film.playing = true; queue(); show(); }
function pause() { film.playing = false; clearTimeout(film.timer); show(); }
const jump = (to) => { film.at = Math.min(Math.max(to, 0), film.steps.length - 1); film.playing = false; clearTimeout(film.timer); show(); };
/** Draws, then keeps the shape that just changed in sight. */
async function show() {
  draw();
  const stage = root.querySelector(".screen"), img = stage?.querySelector("img"), x = film?.steps[film.at];
  if (!img || (x.y == null && film.at > 0)) return;
  try { await img.decode(); } catch { return; }
  if (film?.steps[film.at] === x) stage.scrollTop = film.at ? img.offsetTop - stage.offsetTop + x.y * (img.clientHeight / img.naturalHeight) - stage.clientHeight / 2 : 0;
}

function player(a) {
  const f = film, x = f.steps[f.at];
  if (f.bad) return box("bad", say("تعذر عرض هذا التسجيل.", "This recording couldn’t be played."));
  if (!x) return ["p", { class: "soft", role: "status" }, say("نجهّز العرض…", "Getting it ready…")];
  const small = (name, label, go, off) => ["button", { class: "round", "aria-label": label, title: label, disabled: !!off, onclick: go }, icon(name, 20)];
  return ["div", { class: "film", dir: ar() ? "rtl" : "ltr" },
    ["div", { class: "screen", tabindex: 0, role: "group", "aria-label": say("المخطط وهو يُبنى", "The chart as it was built") }, ["img", { alt: x.text, src: "data:image/svg+xml," + encodeURIComponent(f.frames[x.n].svg) }]],
    ["p", { class: "moment" }, ["i", { class: x.tone }], ["b", null, x.text], x.func && ["span", { class: "soft" }, x.func], ["time", null, x.clock]],
    strip(a, x.at),
    ["input", { type: "range", min: 0, max: f.steps.length - 1, step: 1, "aria-label": say("الخطوة", "Step"), "aria-valuetext": `${x.clock} ${x.text}`, value: String(f.at), oninput: (e) => jump(+e.target.value) }],
    ["div", { class: "deck" },
      ["div", null, small("back", say("الخطوة السابقة", "Previous step"), () => jump(f.at - 1), f.at === 0),
        small(f.playing ? "pause" : "play", f.playing ? say("إيقاف مؤقت", "Pause") : say("تشغيل", "Play"), f.playing ? pause : play),
        small("step", say("الخطوة التالية", "Next step"), () => jump(f.at + 1), f.at >= f.steps.length - 1)],
      ["span", { class: "soft" }, say(`الخطوة ${f.at + 1} من ${f.steps.length}`, `Step ${f.at + 1} of ${f.steps.length}`)],
      ["div", { class: "speeds", role: "group", "aria-label": say("السرعة", "Speed") }, [1, 2, 4].map((n) => ["button", { "aria-pressed": String(f.speed === n), onclick: () => { f.speed = n; queue(); draw(); } }, `${n}×`])]],
    ["p", { class: "soft" }, say("فترات الانتظار الطويلة مختصرة. الوقت المكتوب هو الوقت الحقيقي.", "Long waits are shortened. The time shown is the real one.")]];
}

/** The answer's time from left to right, with a mark for each thing that happened. */
function strip(a, now = null) {
  const at = (ms) => (a.long ? Math.min(ms / a.long, 1) * 100 : 0), sec = Math.round(a.long / 1000), end = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  return ["div", { class: "strip", role: "img", "aria-label": say(`خط زمني فيه ${a.log.length} خطوة. التفاصيل في السجل تحته.`, `A timeline of ${a.log.length} steps. The log below has the details.`) },
    a.log.map((b) => ["i", { class: b.tone, title: `${b.clock} ${b.text}`, style: b.tone === "away" ? `left:${Math.max(at(b.at - b.n * 1000), 0)}%;width:${Math.max(at(Math.min(b.n * 1000, b.at)), 0.6)}%` : `left:${at(b.at)}%` }]), now != null && ["b", { style: `left:${at(now)}%` }], ["span", null, "0:00"], ["span", null, end]];
}
const tones = () => [["edit", say("تعديل", "Editing")], ["try", say("تشغيل وتحقق", "Running and checking")], ["burst", say("لصق أو نص دفعة واحدة", "Pasting, or text at once")], ["help", say("مساعدة", "Help")], ["away", say("خارج النافذة", "Away")]];

function answer(s, a, i) {
  return ["section", { class: "answer", key: "a" + i },
    ["header", null, ["h3", null, `${i + 1}. ${a.title}`], ["span", { class: a.ok ? "mark yes" : "mark" }, icon(a.ok ? "ok" : "x", 15), a.ok ? say("صحيح", "Right") : a.done ? say("غير صحيح", "Not right") : say("لم يصل إليه", "Not reached")]],
    ["p", { class: "soft" }, [a.type, a.made].filter(Boolean).join(say("، ", ". "))], a.task && ["p", null, a.task],
    a.done && [asks(a.asks),
      ["dl", null, a.facts.map(([k, v]) => ["div", null, ["dt", null, k], ["dd", null, v]])],
      a.said && ["p", null, say("جوابه: ", "Their answer: "), ["bdi", { class: "said" }, a.said]],
      a.film > 1 && (film?.i === i ? [player(a), ["button", { class: "push", onclick: () => { shutFilm(); draw(); } }, say("إغلاق العرض", "Close Playback")]]
        : ["button", { class: "push watch", onclick: () => openFilm(s, i) }, icon("play", 15), say("شاهد كيف بناه", "Watch It Being Built")]),
      a.log.length > 0 && [film?.i !== i && strip(a), ["details", null, ["summary", null, say("السجل خطوة بخطوة", "Step-by-step log")], ["ol", { class: "log" }, a.log.map((b) => ["li", { class: b.tone }, ["time", null, b.clock], ["span", null, b.text]])]]],
      a.charts.length > 0 && ["details", null, ["summary", null, say("مخططه عند التسليم", "Their chart when submitted")], ["div", { class: "drawn" }, a.charts.map((svg) => ["img", { alt: say("مخطط الطالب", "The student’s chart"), src: "data:image/svg+xml," + encodeURIComponent(svg) }])]]]];
}

function detail(s) {
  return ["article", { class: "detail", key: s.student + s.ended, tabindex: -1 },
    ["h2", null, s.student], ["p", { class: "soft" }, [s.set, when(s.ended), s.took && say(`استغرق ${s.took}`, `Took ${s.took}`), s.extra && say(`وقت إضافي ${s.extra}%`, `${s.extra}% extra time`)].filter(Boolean).join(say("، ", ", "))],
    ["p", { class: "score" }, say(`${s.good} من ${s.all}`, `${s.good} of ${s.all}`)],
    asks(s.asks),
    s.state === "shut" && box("tip", say("سجل هذا الطالب مقفل. اكتب رمز المعلم الذي وضعته للاختبار.", "This student’s record is locked. Type the teacher’s code you chose for the exam.")),
    s.state === "none" && box("tip", say("هذه النتيجة بلا رمز معلم، فتظهر الدرجة فقط. لترى السجل في المرة القادمة، ضع رمزاً للاختبار قبل أن ترسله، وتأكد أن مسار عند الطالب محدّث.", "This result has no teacher’s code, so only the marks show. To see the record next time, give the exam a code before you send it, and check that the student’s Masar is up to date.")),
    s.answers && [["p", { class: "box tip" }, icon("tip", 16), ["span", null, say("هذه إشارات تساعدك تسأل الطالب، وليست دليلاً على الغش. من ينقل الحل بيده قد لا يظهر عليه شيء، والمجتهد قد يظهر عليه.", "These are reasons to ask, never proof of cheating. Someone copying by hand may show nothing, and an honest student may show something.")]],
      ["ul", { class: "legend" }, tones().map(([t, name]) => ["li", null, ["i", { class: t }], name])], s.answers.map((a, i) => answer(s, a, i))]];
}

function draw() {
  const page = document.documentElement, list = r.students;
  page.lang = lang; page.dir = ar() ? "rtl" : "ltr"; page.toggleAttribute("data-dark", dark);
  document.title = say("نتائج الطلاب - مسار", "Student Results - Masar");
  const tool = (name, label, go, off) => ["button", { class: "tool", disabled: !!off, onclick: go }, icon(nameOf(name, name), 20), ["span", null, label]];
  patch(root, ["div", { class: "desk" },
    ["header", { class: "bar" }, ["div", null, tool("open", say("فتح نتائج", "Open Results"), choose), tool("x", say("مسح الكل", "Clear All"), clear, !files.length)],
      ["h1", null, say("نتائج الطلاب", "Student Results")],
      ["div", null, tool(dark ? "sun" : "moon", dark ? say("فاتح", "Light") : say("داكن", "Dark"), () => { dark = !dark; draw(); }), tool("lang", say("English", "العربية"), () => { lang = ar() ? "en" : "ar"; files.length ? read() : draw(); })]],
    !list.length ? ["main", { class: "empty", key: "empty" }, icon("open", 36), ["h2", null, say("افتح ملفات النتائج", "Open the result files")],
      ["p", null, say("اختر ملفات ‎.masar التي أرسلها طلابك، أو اسحبها إلى هنا.", "Choose the .masar files your students sent you, or drop them here.")],
      ["button", { class: "push main", onclick: choose }, say("اختيار الملفات…", "Choose Files…")],
      ["p", { class: "soft" }, say("تُقرأ الملفات على جهازك ولا تُرسل لأي مكان، وتختفي عند إغلاق الصفحة.", "Files are read on your device and sent nowhere. They’re gone when you close the page.")],
      skipped && box("bad", skipped), r.refused.map((f) => box("bad", `${f.name}: ${f.why}`))]
      : ["main", { class: "class", key: "class" },
        ["nav", { class: "students", "aria-label": say("الطلاب", "Students") },
          (r.shut > 0 || code) && ["form", { class: "unlock", onsubmit: (e) => { e.preventDefault(); code = typed; read(); } },
            ["label", { class: "field" }, ["span", null, say("رمز المعلم", "Teacher’s code")], ["input", { type: "password", value: typed, autocomplete: "off", dir: "auto", oninput: (e) => { typed = e.target.value; } }]],
            ["button", { class: "push main", disabled: busy }, busy ? say("لحظة…", "Opening…") : say("فتح", "Unlock")]],
          r.wrong && !busy && box("bad", say("الرمز لا يفتح كل الملفات. تأكد منه.", "This code doesn’t open every file. Check it.")),
          ["div", { class: "rows" }, list.map((s, i) => ["button", { class: i === on ? "card on" : "card", key: "s" + s.ended + s.student, "aria-current": i === on ? "true" : null, onclick: () => { shutFilm(); on = i; draw(); if (innerWidth <= 760) root.querySelector(".detail")?.scrollIntoView(); } },
            ["b", null, s.student], (s.flag || s.asks.length > 0) && ["span", { class: "ask-dot" }, say("اسأله", "Ask")], ["span", null, `${s.good}/${s.all}`]])],
          skipped && box("bad", skipped), r.refused.map((f) => box("bad", `${f.name}: ${f.why}`))],
        list[on] && detail(list[on])]]);
}

addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e) => { e.preventDefault(); take([...e.dataTransfer.files]); });
try { engine = await start(); root.textContent = ""; draw(); } catch (error) {
  console.error(error);
  root.innerHTML = '<p class="wait">Masar couldn’t start. Try an up-to-date browser.<br>تعذر تشغيل مسار. جرّب متصفحاً حديثاً.</p>';
}
