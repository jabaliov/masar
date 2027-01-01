// Serves the web page on http://localhost:8137 with the Mac build answering its messages, for work on the page
// without a WebAssembly linker. Build the app first with app/mac/build.sh.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { extname, join, normalize } from "node:path";

const root = join(import.meta.dirname, ".."), types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".wasm": "application/wasm" };
let desk, waiting = [];
function fresh() {
  desk?.kill();
  waiting = [];
  desk = spawn(join(root, "build.noindex/Masar.app/Contents/MacOS/Masar"), ["--desk"], { stdio: ["pipe", "pipe", "inherit"] });
  createInterface({ input: desk.stdout }).on("line", (line) => waiting.shift()?.(line));
}
createServer(async (q, s) => {
  if (q.url === "/desk") {
    let body = "";
    for await (const part of q) body += part;
    if (JSON.parse(body).do === "restore" || !desk) fresh();
    const line = await new Promise((done) => { waiting.push(done); desk.stdin.write(body + "\n"); });
    return s.end(line);
  }
  const path = normalize(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html");
  try { const data = await readFile(join(root, "web", path)); s.writeHead(200, { "content-type": types[extname(path)] || "text/plain", "cache-control": "no-store" }); s.end(data); } catch { s.writeHead(404); s.end(); }
}).listen(8137, "127.0.0.1", () => console.log("http://localhost:8137"));
