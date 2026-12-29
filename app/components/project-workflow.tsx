import { useEffect,useState } from "react";
import type { Course,Locale } from "../content/course-schema";
import type { LearningState } from "../learning-state";
import { exerciseProgress } from "../progress/data";

type Project=NonNullable<Course["project"]>;
function parse(value:string|null,length:number):number[]{
  try{
    const parsed:unknown=JSON.parse(value??"[]");
    if(!Array.isArray(parsed))return [];
    return [...new Set(parsed.filter((n):n is number=>Number.isInteger(n)&&n>=0&&n<length))].sort((a,b)=>a-b);
  }catch{return []}
}
export function ProjectWorkflow({project,locale,state}:{project:Project;locale:Locale;state:LearningState}){
  const ru=locale==="ru",id=project.id+"-workflow";
  const saved=exerciseProgress(state.progress,id).draft;
  const [checked,setChecked]=useState(()=>parse(saved,project.steps.length));
  const [busy,setBusy]=useState(false),[error,setError]=useState(false);
  useEffect(()=>{if(!busy)setChecked(parse(saved,project.steps.length))},[saved,project.steps.length,busy]);
  async function toggle(index:number){
    const next=checked.includes(index)?checked.filter(n=>n!==index):[...checked,index].sort((a,b)=>a-b);
    setChecked(next);setBusy(true);setError(false);
    try{await state.updateExercise(id,{draft:JSON.stringify(next)})}
    catch{setChecked(parse(saved,project.steps.length));setError(true)}
    finally{setBusy(false)}
  }
  return <div className="project-workflow">
    <div className="project-workflow-status"><span>{ru?"Выполнено этапов":"Completed stages"}</span><strong>{checked.length}/{project.steps.length}</strong></div>
    <progress value={checked.length} max={project.steps.length} aria-label={ru?"Этапы проекта":"Project stages"}/>
    <ol className="project-step-list">{project.steps.map((step,index)=><li key={index}><label><input type="checkbox" checked={checked.includes(index)} disabled={!state.ready||busy} onChange={()=>void toggle(index)}/><span>{step[locale]}</span></label></li>)}</ol>
    {error&&<p role="alert">{ru?"Не удалось сохранить отметку.":"Could not save the checkpoint."}</p>}
  </div>
}
