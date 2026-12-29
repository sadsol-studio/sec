import { copyFile, mkdir, readdir, readFile, stat, rename, unlink, utimes } from "node:fs/promises";
import { createReadStream, createWriteStream } from "node:fs";
import { resolve, join, extname } from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";

const version = "0.29.3";
const files = ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "pyodide-lock.json", "python_stdlib.zip"];
const args = process.argv.slice(2);
if (args.some(x => x !== "--gzip" && !x.startsWith("--client-dir="))) throw new Error("Usage: node scripts/prepare-static.mjs [--gzip] [--client-dir=PATH]");
const client = resolve(args.find(x => x.startsWith("--client-dir="))?.slice("--client-dir=".length) || "build/client");
const source = resolve("node_modules/pyodide");
if (JSON.parse(await readFile(join(source, "package.json"), "utf8")).version !== version) {
  throw new Error(`Expected the pinned Pyodide ${version}; run npm ci before preparing static files`);
}
if (!(await stat(client)).isDirectory()) throw new Error("Build client directory must exist; run npm run build first");
const destination = join(client, "runtime", "pyodide", version);
await mkdir(destination, { recursive: true });
for (const name of files) {
  const src = join(source, name);
  const dst = join(destination, name);
  const info = await stat(src);
  if (!info.isFile() || !info.size) throw new Error(`Missing Pyodide file: ${name}`);
  await copyFile(src, dst);
  if ((await stat(dst)).size !== info.size) throw new Error(`Incomplete copy: ${name}`);
}
console.log(`Prepared ${files.length} pinned Pyodide files in ${destination}`);

if (args.includes("--gzip")) {
  const types = new Set([".html", ".data", ".css", ".js", ".mjs", ".json", ".svg", ".csv", ".webmanifest", ".txt", ".wasm"]);
  let count = 0, savings = 0;
  async function visit(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile() && types.has(extname(entry.name))) {
        const info = await stat(path);
        if (info.size < 1024) {
          await unlink(path + ".gz").catch(error => { if (error.code !== "ENOENT") throw error; });
          continue;
        }
        const temp = path + `.gz.tmp-${process.pid}`;
        try {
          await pipeline(createReadStream(path), createGzip({ level: 6 }), createWriteStream(temp, { flags: "wx" }));
          const compressed = (await stat(temp)).size;
          if (compressed < info.size) {
            await rename(temp, path + ".gz");
            await utimes(path + ".gz", info.atime, info.mtime);
            count++; savings += info.size - compressed;
          } else {
            await unlink(path + ".gz").catch(error => { if (error.code !== "ENOENT") throw error; });
          }
        } finally {
          await unlink(temp).catch(error => { if (error.code !== "ENOENT") throw error; });
        }
      }
    }
  }
  await visit(client);
  console.log(`Precompressed ${count} files; saved ${(savings / 1024 / 1024).toFixed(1)} MiB over uncompressed transfers`);
}
