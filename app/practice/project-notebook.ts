import type { Course, Locale } from "../content/course-schema";

export function projectNotebook(course: Course, locale: Locale) {
  if (!course.project?.brief) throw new Error("Project brief unavailable");
  const ru = locale === "ru", p = course.project, brief = p.brief!;
  type Cell = {cell_type:"markdown"|"code";id:string;metadata:Record<string,unknown>;source:string;execution_count?:null;outputs?:unknown[]};
  const cells:Cell[]=[];
  const md=(id:string,source:string)=>cells.push({cell_type:"markdown",id,metadata:{},source});
  const code=(id:string,source:string)=>cells.push({cell_type:"code",id,metadata:{},source,execution_count:null,outputs:[]});
  md("brief",`# ${p.title[locale]}\n\n${p.summary[locale]}\n\n## ${ru?"Исходные данные":"Input data"}\n${brief.data[locale]}`);
  md("references",`## ${ru?"Изучите примеры курса":"Course examples"}\n${brief.lessons.map(id=>"- "+(course.lessons.find(l=>l.id===id)?.title[locale]??id)).join("\n")}`);
  p.steps.forEach((step,i)=>{
    md("step-"+(i+1),`## ${ru?"Этап":"Step"} ${i+1}\n${step[locale]}`);
    code("work-"+(i+1),ru?"# Ваш код или результаты этого этапа\n":"# Your code or results for this step\n");
  });
  if(p.exercise){
    md("checkpoint",`## ${ru?"Проверочный этап":"Checkpoint"}\n${p.exercise.description[locale]}`);
    code("starter",p.exercise.starter);
    code("checks",p.exercise.checks.map(x=>"assert ("+x.expression+")").join("\n"));
  }
  md("report",`## ${ru?"Что сдать":"Deliverables"}\n${brief.deliverables[locale]}\n\n## ${ru?"Критерии проверки":"Acceptance criteria"}\n${brief.criteria[locale]}\n\n## ${ru?"ВЫВОДЫ":"Conclusions"}\n${ru?"Запишите свои результаты, ошибки и следующий шаг.":"Record your results, errors and next step."}`);
  return {nbformat:4,nbformat_minor:5,metadata:{kernelspec:{display_name:"Python 3",language:"python",name:"python3"}},cells};
}
export function downloadProjectNotebook(course:Course,locale:Locale) {
  const documentData=projectNotebook(course,locale);
  const url=URL.createObjectURL(new Blob([JSON.stringify(documentData,null,2)],{type:"application/x-ipynb+json"}));
  const link=document.createElement("a");link.href=url;link.download=course.project!.id+"-project.ipynb";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
