import { z } from "zod";
import PLOT_HELPER from "./plot_helpers.py?raw";

const plotSchema = z.strictObject({
  kind: z.enum(["line","scatter","bar"]),
  title: z.string().max(120),
  xlabel: z.string().max(60),
  ylabel: z.string().max(60),
  points: z.array(z.tuple([z.number().min(-1e12).max(1e12),z.number().min(-1e12).max(1e12)])).min(1).max(200),
});
export type PlotData = z.infer<typeof plotSchema>;

const resultSchema = z.object({
  kind: z.literal("result"),
  output: z.string().max(8192),
  error: z.string().max(8192).nullable(),
  checks: z.array(z.boolean()).max(8),
  charts: z.array(plotSchema).max(6),
});
export type PythonResult = z.infer<typeof resultSchema>;



const workerSource = String.raw`
self.onmessage = async (event) => {
  const { root, code, expressions, assets } = event.data;
  let output = "";
  let reportedError = "";
  const append = (current, line) => (current + line + "\n").slice(0, 8192);
  try {
    // The parent fetches only the five pinned public runtime assets, then transfers
    // their bytes. The opaque sandbox never requests a private Site cookie.
    const runtime = new Map(Object.entries(assets).map(([name, blob]) => [root + name, blob]));
    const nativeImport = self.importScripts.bind(self);
    const sourceUrls = new Map();
    self.importScripts = (...urls) => {
      const local = urls.map(url => {
        const key = new URL(String(url), root).href;
        const blob = runtime.get(key);
        if (!blob || !key.endsWith(".js")) throw Error("Runtime script is not available");
        if (!sourceUrls.has(key)) sourceUrls.set(key, URL.createObjectURL(blob));
        return sourceUrls.get(key);
      });
      return nativeImport(...local);
    };
    self.fetch = async input => {
      const key = new URL(input instanceof Request ? input.url : String(input), root).href;
      const blob = runtime.get(key);
      if (!blob) throw Error("Network is disabled in the Python sandbox");
      return new Response(blob, { headers: { "Content-Type": blob.type } });
    };
    importScripts(root + "pyodide.js");
    const python = await loadPyodide({
      indexURL: root,
      jsglobals: Object.create(null),
      stdout: (line) => { output = append(output, line); },
      stderr: (line) => { reportedError = append(reportedError, line); }
    });
    postMessage({ kind: "ready" });
    const scope = python.runPython("dict(__name__='__main__')");
    try {
      python.runPython(
        ${JSON.stringify(PLOT_HELPER)},
        { globals: scope }
      );
      python.runPython(code, { globals: scope });
      const charts = JSON.parse(python.runPython(
        "__import__('json').dumps(__sadsol_charts, allow_nan=False)",
        { globals: scope }
      ));
      const checks = [];
      if (expressions.length) {
        for (const expression of expressions) {
          try { checks.push(python.runPython("bool(" + expression + ")", { globals: scope }) === true); }
          catch { checks.push(false); }
        }
      }
      postMessage({ kind: "result", output, error: reportedError || null, checks, charts });
    } finally {
      scope.destroy();
    }
  } catch (error) {
    postMessage({ kind: "result", output, error: String(error).slice(0, 8192), checks: [], charts: [] });
  }
};
`;

function frameDocument(origin: string, root: string) {
  const source = JSON.stringify(workerSource).replaceAll("<", "\\u003c");
  const script = `
    addEventListener("message", function connect(event) {
      if (event.origin !== ${JSON.stringify(origin)} || event.source !== parent || event.data !== "sadsol-python" || !event.ports[0]) return;
      removeEventListener("message", connect);
      const port = event.ports[0];
      let worker;
      port.onmessage = ({ data }) => {
        if (data === "stop") { worker?.terminate(); port.close(); return; }
        if (worker || typeof data?.code !== "string" || data.code.length > 16000 || !Array.isArray(data.expressions) || data.expressions.length > 8 || !data.expressions.every((expression) => typeof expression === "string" && expression.length > 0 && expression.length <= 500)) return;
        const url = URL.createObjectURL(new Blob([${source}], { type: "text/javascript" }));
        worker = new Worker(url);
        URL.revokeObjectURL(url);
        worker.onmessage = ({ data: result }) => {
          port.postMessage(result);
          if (result?.kind === "result") worker.terminate();
        };
        worker.onerror = () => {
          port.postMessage({ kind: "failed" });
          worker.terminate();
        };
        worker.postMessage({ root: ${JSON.stringify(root)}, code: data.code, expressions: data.expressions, assets: data.assets });
      };
    });
  `;
  const policy = `default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'`;
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><script>${script}</script>`;
}

const runtimeFiles = {
  "pyodide.js":"text/javascript",
  "pyodide.asm.js":"text/javascript",
  "pyodide.asm.wasm":"application/wasm",
  "pyodide-lock.json":"application/json",
  "python_stdlib.zip":"application/zip",
} as const;
type RuntimeAssets = Record<keyof typeof runtimeFiles,Blob>;
const runtimeRoot = "/runtime/pyodide/0.29.3/";
let cachedRuntime: Promise<RuntimeAssets> | undefined;

// The code and expressions supplied by the learner do not affect these URLs.
// No requests from the sandbox are proxied through the authenticated page.
function fetchRuntime(){
  if(!cachedRuntime){
    cachedRuntime=Promise.all(Object.entries(runtimeFiles).map(async ([name,type])=>{
      const res=await fetch(runtimeRoot+name,{credentials:"same-origin",redirect:"error",signal:AbortSignal.timeout(20000)});
      if(!res.ok)throw Error("Python runtime asset unavailable");
      const bytes=await res.arrayBuffer();
      if(!bytes.byteLength||bytes.byteLength>25*1024*1024)throw Error("Invalid Python runtime asset");
      if(name.endsWith(".wasm")&&new Uint8Array(bytes,0,4).join(",")!=="0,97,115,109")throw Error("Invalid WASM runtime");
      if(name.endsWith(".zip")&&new Uint8Array(bytes,0,2).join(",")!=="80,75")throw Error("Invalid runtime archive");
      if(name.endsWith(".json"))JSON.parse(new TextDecoder().decode(bytes));
      return [name,new Blob([bytes],{type})] as const;
    })).then(items=>Object.fromEntries(items) as RuntimeAssets).catch(error=>{cachedRuntime=undefined;throw error;});
  }
  return cachedRuntime;
}
async function waitForRuntime(signal:AbortSignal){
  if(signal.aborted)throw new DOMException("Execution stopped","AbortError");
  let cancel:()=>void=()=>{};
  const aborted = new Promise<never>((_,reject)=>{cancel=()=>reject(new DOMException("Execution stopped","AbortError"));signal.addEventListener("abort",cancel,{once:true});});
  try{return await Promise.race([fetchRuntime(),aborted]);}finally{signal.removeEventListener("abort",cancel);}
}
export async function runPython(code: string, expressions: string[], signal: AbortSignal): Promise<PythonResult> {
  const assets=await waitForRuntime(signal);
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Execution stopped", "AbortError"));
      return;
    }
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "Isolated Python runtime";
    frame.sandbox.add("allow-scripts");
    const channel = new MessageChannel();
    const root = new URL("/runtime/pyodide/0.29.3/", location.origin).href;
    let timer: number;
    let ready = false;

    function finish() {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      channel.port1.postMessage("stop");
      channel.port1.close();
      frame.remove();
    }

    function stop() {
      finish();
      reject(new DOMException("Execution stopped", "AbortError"));
    }

    function timeout(message: string) {
      finish();
      reject(new Error(message));
    }

    timer = window.setTimeout(() => timeout("load"), 20000);
    signal.addEventListener("abort", stop, { once: true });
    channel.port1.onmessage = ({ data }) => {
      if (data?.kind === "ready" && !ready) {
        ready = true;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => timeout("limit"), 5000);
        return;
      }
      const result = resultSchema.safeParse(data);
      if (result.success) {
        finish();
        resolve(result.data);
      } else {
        timeout("load");
      }
    };
    frame.onload = () => {
      frame.contentWindow?.postMessage("sadsol-python", "*", [channel.port2]);
      channel.port1.postMessage({ code, expressions, assets });
    };
    frame.srcdoc = frameDocument(location.origin, root);
    document.body.append(frame);
  });
}
