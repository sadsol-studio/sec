import { useState, useId } from "react";
import type { Locale } from "../content/course-schema";
import { readNotebook } from "./notebook";

export function NotebookImport({locale,onImport,disabled}:{locale:Locale;onImport:(code:string)=>void;disabled:boolean}) {
  const ru=locale==="ru";
  const fileId=useId(),cellsId=useId();
  const [cells,setCells]=useState<string[]>([]);
  const [choice,setChoice]=useState("all");
  const [message,setMessage]=useState("");
  const full=cells.join("\n\n");
  const code=choice==="all"?full:cells[Number(choice)]??"";
  return <div className="notebook-import">
    <label htmlFor={fileId}>{ru?"Импорт Jupyter Notebook":"Import Jupyter Notebook"}</label>
    <input id={fileId} type="file" accept=".ipynb,application/json" disabled={disabled} onChange={async(event)=>{
      setCells([]);setMessage("");
      const file=event.target.files?.[0];event.target.value="";
      if(!file)return;
      try{const result=await readNotebook(file);setCells(result);setChoice(result.join("\n\n").length<=16000?"all":String(result.findIndex(item=>item.length<=16000)));setMessage(ru?`Доступно ячеек с кодом: ${result.length}`:`${result.length} code cell${result.length===1?"":"s"} ready`);}
      catch{setMessage(ru?"Не удалось прочитать блокнот. Нужен .ipynb до 1 МБ с кодом.":"Could not read notebook. Use a .ipynb file up to 1 MB containing code.");}
    }}/>
    <p role="status">{message}</p>
    {cells.length>0&&<>
      <label htmlFor={cellsId}>{ru?"Ячейки для импорта":"Cells to import"}</label>
      <select id={cellsId} value={choice} onChange={event=>setChoice(event.target.value)}>
        <option value="all" disabled={full.length>16000}>{ru?"Все ячейки":"All code cells"}</option>
        {cells.map((cell,index)=><option key={index} value={index} disabled={cell.length>16000}>{ru?"Ячейка":"Cell"} {index+1} · {cell.length} {ru?"симв.":"chars"}</option>)}
      </select><pre>{code.slice(0,800)}{code.length>800?"…":""}</pre>
      <p>{ru?"Импорт заменит текущий черновик, но не запустит код.":"Import replaces the current draft but does not run the code."}</p>
      <button type="button" className="button secondary" disabled={disabled||!code||code.length>16000} onClick={()=>{onImport(code);setCells([]);setMessage(ru?"Код импортирован":"Code imported");}}>{ru?"Импортировать код":"Import notebook code"}</button>
    </>}
  </div>;
}
