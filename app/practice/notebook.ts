import { z } from "zod";
import plotHelper from "./plot_helpers.py?raw";
const notebookSchema = z.object({
  nbformat: z.literal(4),
  cells: z.array(z.object({cell_type:z.string(),source:z.union([z.string(),z.array(z.string()).max(20000)])})).max(1000),
});
export async function readNotebook(file: File) {
  if (file.size>1024*1024) throw new Error("Notebook exceeds size limit");
  const notebook=notebookSchema.parse(JSON.parse(await file.text()));
  const cells=notebook.cells.filter(cell=>cell.cell_type==="code").map(cell=>Array.isArray(cell.source)?cell.source.join(""):cell.source).filter(code=>code.trim());
  if (!cells.length || cells.every(code=>code.length>16000)) throw new Error("No usable code cell");
  return cells;
}
export function saveNotebook(filename:string,title:string,description:string,source:string,checks:string[]=[]){
  const usesPlot = /\b(?:plot|histogram)\s*\(/.test(source) && !/^\s*(?:from matplotlib|import matplotlib)/m.test(source);
  const plottingCells = usesPlot ? [
    {cell_type:"markdown",id:"plot-note",metadata:{},source:"This notebook uses the platform plotting helper. Install matplotlib in local Python if needed; Colab normally provides it. / Для графиков в локальном Python установите matplotlib при необходимости."},
    {cell_type:"code",id:"plot-helper",metadata:{},source:plotHelper+"\n\n_sadsol_plot = plot\n"+
      ["def plot(points, kind='scatter', title='', xlabel='', ylabel=''):","    _sadsol_plot(points, kind, title, xlabel, ylabel)","    import matplotlib.pyplot as plt","    xs, ys = zip(*__sadsol_charts[-1]['points'])","    plt.figure()","    getattr(plt, kind if kind != 'line' else 'plot')(xs, ys)","    plt.title(title); plt.xlabel(xlabel); plt.ylabel(ylabel)","    plt.show()"].join("\n"),
      execution_count:null,outputs:[]},
  ] : [];
  const notebook={nbformat:4,nbformat_minor:5,metadata:{kernelspec:{display_name:"Python 3",language:"python",name:"python3"}},cells:[
    {cell_type:"markdown",id:"exercise",metadata:{},source:`# ${title}\n\n${description}`},
    ...plottingCells,
    {cell_type:"code",id:"code",metadata:{},source,execution_count:null,outputs:[]},
    ...(checks.length?[{cell_type:"code",id:"checks",metadata:{},source:checks.map(expression=>"assert ("+expression+")").join("\n"),execution_count:null,outputs:[]}]:[])
  ]};
  const url=URL.createObjectURL(new Blob([JSON.stringify(notebook,null,2)],{type:"application/x-ipynb+json"}));
  const link=document.createElement("a");
  link.href=url;link.download=filename;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
