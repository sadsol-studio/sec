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
  const { root, code, expressions } = event.data;
  let output = "";
  let reportedError = "";
  const append = (current, line) => (current + line + "\n").slice(0, 8192);
  try {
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
        worker.postMessage({ root: ${JSON.stringify(root)}, code: data.code, expressions: data.expressions });
      };
    });
  `;
  const policy = `default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' ${root}; worker-src blob:; connect-src ${root}; frame-src 'none'; form-action 'none'; base-uri 'none'`;
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><script>${script}</script>`;
}

export function runPython(code: string, expressions: string[], signal: AbortSignal): Promise<PythonResult> {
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
      channel.port1.postMessage({ code, expressions });
    };
    frame.srcdoc = frameDocument(location.origin, root);
    document.body.append(frame);
  });
}
