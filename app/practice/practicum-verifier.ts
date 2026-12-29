import type {Exercise,Locale} from "../content/course-schema";
import type {AppliedTask} from "../content/applied-practice.generated";
type L={ru:string;en:string};
type Base={lessonId:string;title:L;instructions:L};
export type Rule={id:string;label:L}&({kind:"exact";expected:string|boolean|number}|{kind:"range";min:number;max:number}|{kind:"disjoint";left:string;right:string}|{kind:"mse"|"accuracy";actual:string;predicted:string;metric:string;tolerance:number});
export type CsvConfig={idColumn:string;actualColumn:string;predictedColumn:string;metric:"accuracy"|"mse";ruleId:string;minRows:number};
export type LocalVerifier=Base&{mode:"local";starter:string;validator:string;rules:Rule[];csv?:CsvConfig};
export type Verifier=LocalVerifier|(Base&{mode:"browser";exercise:Exercise})|(Base&{mode:"case";task:AppliedTask});
export type RuleResult={id:string;label:L;passed:boolean;actual?:string};
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const own=(o:Record<string,unknown>,identifier:string)=>Object.hasOwn(o,identifier)?o[identifier]:undefined;
function vector(v:unknown):v is (number|string)[]{return Array.isArray(v)&&v.length>0&&v.length<=100000&&v.every(x=>finite(x)||typeof x==="string"&&x.length<=200);}
function metric(actual:unknown,predict:unknown,kind:"mse"|"accuracy"):number|null{
 if(!vector(actual)||!vector(predict)||actual.length!==predict.length)return null;
 if(kind==="accuracy")return actual.reduce<number>((sum,v,i)=>sum+Number(v===predict[i]),0)/actual.length;
 if(!actual.every(finite)||!predict.every(finite))return null;
 const n=actual.reduce((sum,v,i)=>sum+(v-predict[i])**2,0)/actual.length;
 return finite(n)?n:null;
}
export function evaluateReport(v:LocalVerifier,report:unknown):RuleResult[]{
 if(!object(report)||report.version!==1||report.lessonId!==v.lessonId||!object(report.results)||!object(report.evidence))throw new Error("Invalid report");
 const {results,evidence}=report;
 return v.rules.map(rule=>{
  const value=own(results,rule.id);let passed=false;let actual:string|undefined;
  if(rule.kind==="exact"){passed=value===rule.expected;actual=String(value??"—");}
  else if(rule.kind==="range"){passed=finite(value)&&value>=rule.min&&value<=rule.max;actual=String(value??"—");}
  else if(rule.kind==="disjoint"){
   const a=own(evidence,rule.left),b=own(evidence,rule.right);
   if(vector(a)&&vector(b)){const x=new Set(a),y=new Set(b);passed=x.size===a.length&&y.size===b.length&&b.every(id=>!x.has(id));actual=`${a.length} / ${b.length}`;}
  }else{
   const m=metric(own(evidence,rule.actual),own(evidence,rule.predicted),rule.kind),reported=own(results,rule.metric);
   passed=m!==null&&finite(reported)&&Math.abs(m-reported)<=rule.tolerance;actual=m===null?"—":String(m);
  }
  return {id:rule.id,label:rule.label,passed,actual};
 });
}
export function parsePredictionCsv(csv:string,cfg:CsvConfig){
 if(csv.length>4_000_000)throw new Error("CSV too large");
 // RFC-style quoted fields, including commas and escaped quotes; reject malformed rows.
 const rows:string[][]=[];let row:string[]=[],field="",quoted=false,closed=false;
 const push=()=>{row.push(field);field="";closed=false;};
 const newline=()=>{push();if(row.some(x=>x!==""))rows.push(row);row=[];};
 for(let i=0;i<csv.length;i++){const c=csv[i];if(quoted){if(c==='"'&&csv[i+1]==='"'){field+='"';i++;}else if(c==='"'){quoted=false;closed=true;}else field+=c;continue;}
 if(c==='"'){if(field||closed)throw new Error("Malformed CSV");quoted=true;continue;}if(c===','){push();continue;}if(c==='\n'||c==='\r'){if(c==='\r'&&csv[i+1]==='\n')i++;newline();continue;}if(closed)throw new Error("Malformed CSV");field+=c;
 }
 if(quoted)throw new Error("Unclosed quote");if(row.length||field||closed)newline();
 const head=rows.shift()?.map((x,i)=>i===0?x.replace(/^\uFEFF/,"").trim():x.trim())??[];
 const indices=[cfg.idColumn,cfg.actualColumn,cfg.predictedColumn].map(k=>head.indexOf(k));
 if(new Set(head).size!==head.length||indices.some(i=>i<0)||rows.length<cfg.minRows||rows.length>100000)throw new Error("Invalid CSV columns/rows");
 const ids=new Set<string>(),actual:(number|string)[]=[],predictions:(number|string)[]=[];
 for(const r of rows){if(r.length!==head.length)throw new Error("Invalid CSV row");const [id,a,p]=indices.map(i=>r[i].trim());if(!id||ids.has(id)||!a||!p||id.length>200||a.length>200||p.length>200)throw new Error("Invalid CSV row");ids.add(id);if(cfg.metric==="mse"){const x=Number(a),y=Number(p);if(!finite(x)||!finite(y))throw new Error("Invalid numeric result");actual.push(x);predictions.push(y);}else {actual.push(a);predictions.push(p);}}
 const value=metric(actual,predictions,cfg.metric);if(value===null)throw new Error("Invalid metric");return {metric:value,ids:[...ids],actual,predictions};
}
export function makeNotebook(v:LocalVerifier,locale:Locale){
 const md=(s:string)=>({cell_type:"markdown",metadata:{},source:s.split(/(?<=\n)/)});
 const code=(s:string)=>({cell_type:"code",metadata:{},execution_count:null,outputs:[],source:s.split(/(?<=\n)/)});
 const exporter=`\n\n# Export the automatically measured results\nimport json as _json\nwith open(${JSON.stringify(v.lessonId+"-result.json")}, "w", encoding="utf-8") as _f:\n    _json.dump({"lessonId": ${JSON.stringify(v.lessonId)}, "version": 1, "results": results, "evidence": evidence}, _f, ensure_ascii=False, allow_nan=False)\nprint("Result:", ${JSON.stringify(v.lessonId+"-result.json")})\n`;
 const csvRule=v.csv?v.rules.find(r=>(r.kind==="mse"||r.kind==="accuracy")&&r.metric===v.csv!.ruleId):undefined;
 const csvExport=v.csv&&csvRule&&(csvRule.kind==="mse"||csvRule.kind==="accuracy")?`\nimport csv as _csv\nwith open(${JSON.stringify(v.lessonId+"-predictions.csv")}, "w", newline="", encoding="utf-8") as _f:\n    _w = _csv.writer(_f)\n    _w.writerow(${JSON.stringify([v.csv.idColumn,v.csv.actualColumn,v.csv.predictedColumn])})\n    _a = evidence[${JSON.stringify(csvRule.actual)}]\n    _p = evidence[${JSON.stringify(csvRule.predicted)}]\n    _ids = evidence.get("test_ids", list(range(len(_a))))\n    assert len(_a) == len(_p) == len(_ids)\n    _w.writerows(zip(_ids,_a,_p))\nprint("CSV:", ${JSON.stringify(v.lessonId+"-predictions.csv")})\n`:"";
 return {nbformat:4,nbformat_minor:4,metadata:{kernelspec:{display_name:"Python 3",language:"python",name:"python3"},language_info:{name:"python"}},cells:[md("# "+v.title[locale]+"\n\n"+v.instructions[locale]),code(v.starter),md(locale==="ru"?"## Итоговая проверка\nПосле реализации запустите эту ячейку. Загрузите созданный JSON на платформу.":"## Final checks\nRun this cell after implementing the solution. Upload the generated JSON."),code(v.validator+exporter+csvExport)]};
}
export function verifierPassed(p:{independent:boolean;assisted:boolean}){return p.independent||p.assisted;}
