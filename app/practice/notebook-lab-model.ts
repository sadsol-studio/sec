import { z } from "zod";
import type { PlotData, PythonResult } from "./sandbox.client";

export const NOTEBOOK_STORAGE_KEY = "sadsol-notebook-lab-v1";
export const notebookStorageKey = (accountId: string|null = null) => accountId === null ? NOTEBOOK_STORAGE_KEY : NOTEBOOK_STORAGE_KEY + ":account:" + encodeURIComponent(accountId);
export const MAX_CELLS = 20;
export const MAX_CELL_CHARS = 8000;
export const MAX_NOTEBOOK_CHARS = 32000;
export const MAX_EXECUTION_CHARS = 16000;
export const MAX_IMPORT_BYTES = 1024 * 1024;
export const MAX_HISTORY = 8;

const cellSchema = z.strictObject({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
  kind: z.enum(["code", "markdown"]),
  source: z.string().max(MAX_CELL_CHARS),
});
const cellsSchema = z.array(cellSchema).min(1).max(MAX_CELLS).refine(
  cells => new Set(cells.map(c => c.id)).size === cells.length &&
    cells.reduce((n, c) => n + c.source.length, 0) <= MAX_NOTEBOOK_CHARS,
  "Invalid notebook size or cell identifiers",
);
const chartSchema = z.strictObject({
  kind: z.enum(["line", "scatter", "bar"]),
  title: z.string().max(120),
  xlabel: z.string().max(60),
  ylabel: z.string().max(60),
  points: z.array(z.tuple([z.number().min(-1e12).max(1e12), z.number().min(-1e12).max(1e12)])).min(1).max(200),
});
const historySchema = z.strictObject({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
  date: z.string().max(40),
  title: z.string().max(100),
  parameters: z.string().max(1000),
  cells: cellsSchema,
  output: z.string().max(8192),
  error: z.string().max(8192).nullable(),
  charts: z.array(chartSchema).max(6),
});
const savedSchema = z.strictObject({
  version: z.literal(1),
  cells: cellsSchema,
  title: z.string().max(100),
  parameters: z.string().max(1000),
  history: z.array(historySchema).max(MAX_HISTORY),
}).refine(saved => new Set(saved.history.map(run => run.id)).size === saved.history.length);
export type NotebookCell = z.infer<typeof cellSchema>;
export type NotebookRun = z.infer<typeof historySchema>;
export type NotebookState = z.infer<typeof savedSchema>;

export function newCell(kind: NotebookCell["kind"], source = ""): NotebookCell {
  return { id: "cell-" + crypto.randomUUID(), kind, source };
}

export const INITIAL_CELLS: NotebookCell[] = [
  { id: "intro", kind: "markdown", source: "# Learning-rate experiment\n\nChange learning_rate in the first code cell. Run through the last cell and compare two experiments.\n\n# Эксперимент со скоростью обучения\n\nИзмените learning_rate в первой ячейке кода, запустите до последней и сравните эксперименты." },
  { id: "parameters", kind: "code", source: "learning_rate = 0.1\nsteps = 15\ninitial_weight = 8.0\ntarget = 2.0" },
  { id: "training", kind: "code", source: "weight = initial_weight\nlosses = []\nfor step in range(steps):\n    loss = (weight - target) ** 2\n    losses.append((step, loss))\n    weight -= learning_rate * 2 * (weight - target)\nprint(\"Final weight:\", round(weight, 4))" },
  { id: "visualization", kind: "code", source: 'plot(losses, kind="line", title="Training loss", xlabel="Step", ylabel="Loss")' },
];
export const INITIAL_STATE: NotebookState = {
  version: 1, cells: INITIAL_CELLS, title: "", parameters: "", history: [],
};

export function validCells(cells: NotebookCell[]) {
  return cellsSchema.safeParse(cells).success;
}

/**
 * Cumulative replay in one isolated runtime/scope. Compiling each cell
 * separately preserves its code boundary, including imports, multiline
 * string literals and standalone indented constructs. No user code is run
 * outside the existing browser sandbox.
 */
export function executionPlan(cells: NotebookCell[], stopIndex = cells.length - 1) {
  const prefix = cells.slice(0, stopIndex + 1);
  const executable = prefix.filter(cell => cell.kind === "code" && cell.source.trim());
  const code = prefix.flatMap((cell, i) => {
    if (cell.kind !== "code" || !cell.source.trim()) return [];
    const literal = JSON.stringify(cell.source).replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029");
    return [`exec(compile(${literal}, "<notebook cell ${i + 1}>", "exec"), globals())`];
  }).join("\n");
  const permitted = validCells(cells) && code.length <= MAX_EXECUTION_CHARS;
  return { prefix, code, count: executable.length, permitted };
}
export function makeRun(cells: NotebookCell[], title: string, parameters: string, result: PythonResult): NotebookRun {
  return historySchema.parse({
    id: "run-" + crypto.randomUUID(), date: new Date().toISOString(),
    title: title.slice(0, 100), parameters: parameters.slice(0, 1000),
    cells: cells.map(c => ({ ...c })), output: result.output,
    error: result.error, charts: result.charts,
  });
}
export function parseNotebookState(text: string): NotebookState {
  return savedSchema.parse(JSON.parse(text));
}
export function loadNotebookState(accountId: string|null = null): { state: NotebookState; savedError: boolean } {
  try {
    const raw = localStorage.getItem(notebookStorageKey(accountId));
    return { state: raw === null ? INITIAL_STATE : parseNotebookState(raw), savedError: false };
  } catch {
    return { state: INITIAL_STATE, savedError: true };
  }
}
export function persistNotebookState(state: NotebookState, accountId: string|null = null) {
  const value = savedSchema.parse(state);
  localStorage.setItem(notebookStorageKey(accountId), JSON.stringify(value));
}
const externalNotebookSchema = z.object({
  nbformat: z.literal(4),
  cells: z.array(z.object({
    cell_type: z.string(),
    source: z.union([z.string(), z.array(z.string()).max(10000)]),
    metadata: z.unknown().optional(),
  })).min(1).max(MAX_CELLS + 1),
});
/** Only recognized source text is imported. No output HTML, metadata, or execution counts. */
export async function importNotebook(file: File): Promise<NotebookCell[]> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error("Notebook exceeds the import limit");
  const data = externalNotebookSchema.parse(JSON.parse(await file.text()));
  const cells: NotebookCell[] = [];
  for (const cell of data.cells) {
    const text = Array.isArray(cell.source) ? cell.source.join("") : cell.source;
    // Only remove our exact, fixed export helper (not arbitrary metadata).
    if (cell.cell_type === "code" && text === LOCAL_PLOT_HELPER) continue;
    if (cell.cell_type !== "code" && cell.cell_type !== "markdown") throw new Error("Unsupported cell type");
    cells.push(newCell(cell.cell_type, text));
  }
  return cellsSchema.parse(cells);
}

const LOCAL_PLOT_HELPER = `# sadsol. sec local plotting adapter; matplotlib is required.
# The exported notebook runs these functions locally, not on the platform.
def plot(points, kind="scatter", title="", xlabel="", ylabel=""):
    import matplotlib.pyplot as plt
    xs, ys = zip(*list(points))
    fig, ax = plt.subplots()
    if kind == "line": ax.plot(xs, ys)
    elif kind == "bar": ax.bar(xs, ys)
    elif kind == "scatter": ax.scatter(xs, ys)
    else: raise ValueError("Unknown chart kind")
    ax.set(title=title, xlabel=xlabel, ylabel=ylabel)
    plt.show()

def histogram(values, bins=10, title="", xlabel="", ylabel="Count"):
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots()
    ax.hist(list(values), bins=bins)
    ax.set(title=title, xlabel=xlabel, ylabel=ylabel)
    plt.show()`;

export function notebookDocument(cells: NotebookCell[]) {
  const parsed = cellsSchema.parse(cells);
  const usesPlot = parsed.some(c => c.kind === "code" && /\b(?:plot|histogram)\s*\(/.test(c.source));
  let helperId = "sadsol-plot-adapter";
  while (parsed.some(cell => cell.id === helperId)) helperId += "-x";
  const code = (id: string, source: string) => ({ cell_type: "code", id, metadata: {}, source, execution_count: null, outputs: [] });
  return {
    nbformat: 4, nbformat_minor: 5,
    metadata: { kernelspec: { display_name: "Python 3", language: "python", name: "python3" } },
    cells: [
      ...(usesPlot ? [code(helperId, LOCAL_PLOT_HELPER)] : []),
      ...parsed.map(c => c.kind === "code" ? code(c.id, c.source) :
        ({ cell_type: "markdown", id: c.id, metadata: {}, source: c.source })),
    ],
  };
}
export function downloadNotebook(cells: NotebookCell[]) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(notebookDocument(cells), null, 2)], {
    type: "application/x-ipynb+json",
  }));
  const a = document.createElement("a"); a.href = url; a.download = "sadsol-notebook.ipynb"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function compatibleChartPair(a: NotebookRun, b: NotebookRun): [PlotData, PlotData] | null {
  for (const x of a.charts) {
    if (x.kind === "bar") continue;
    const y = b.charts.find(c => c.kind === x.kind && c.xlabel === x.xlabel && c.ylabel === x.ylabel && c.title === x.title);
    if (y) return [x, y];
  }
  return null;
}
