import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import { Readable } from "node:stream";

const assets = new Map([
  ["pyodide.js", "text/javascript"],
  ["pyodide.asm.js", "text/javascript"],
  ["pyodide.asm.wasm", "application/wasm"],
  ["pyodide-lock.json", "application/json"],
  ["python_stdlib.zip", "application/zip"],
]);

export async function loader({ params }: { params: { asset?: string } }) {
  const asset = params.asset ?? "";
  const mime = assets.get(asset);
  if (!mime) return new Response(null, { status: 404 });
  const path = resolve("node_modules/pyodide", asset);
  const details = await stat(path);
  const stream = Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>;
  return new Response(stream, {
    headers: {
      "Content-Type": mime,
      "Content-Length": String(details.size),
      "Access-Control-Allow-Origin": "*",
      "Cross-Origin-Resource-Policy": "cross-origin",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
