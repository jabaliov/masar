// Reaches Masar itself, the same Blood code as the Mac app, compiled for the browser.
const enc = new TextEncoder(), dec = new TextDecoder();

export async function start() {
  if (location.port === "8137") return remote();
  const answer = await fetch("masar.wasm");
  if (!answer.ok) throw new Error("masar.wasm " + answer.status);
  const { instance } = await WebAssembly.instantiateStreaming(answer, imports(() => instance));
  return local(instance);
}

export function local(instance) {
  const w = instance.exports;
  if (w.__wasm_call_ctors) w.__wasm_call_ctors();
  const desk = w.masar_open();
  const lend = (bytes) => { const at = Number(w.blood_alloc(bytes.length || 1, 16)) >>> 0; if (!at) throw new Error("out of memory"); new Uint8Array(w.memory.buffer, at, bytes.length).set(bytes); return at; };
  return (message) => {
    const bytes = enc.encode(JSON.stringify(message)), at = lend(bytes);
    const n = Number(w.masar_send(desk, at, bytes.length));
    w.blood_free(at, bytes.length || 1);
    const out = lend(new Uint8Array(n));
    w.masar_read(desk, out, n);
    const text = dec.decode(new Uint8Array(w.memory.buffer, out, n));
    w.blood_free(out, n || 1);
    return JSON.parse(text);
  };
}

export function imports() { return {}; }

// While developing: scripts/web-dev.mjs runs the Mac build and passes messages on.
function remote() { return async (message) => (await fetch("/desk", { method: "POST", body: JSON.stringify(message) })).json(); }
