/** A deliberately limited teaching simulator. Nothing in this module invokes a
 * shell, host filesystem, subprocess, network, or server endpoint. */
export const TERMINAL_LESSONS = ["developer-tools-shell", "developer-tools-pipeline", "developer-tools-git", "linux-paths", "linux-log-filter", "bash-formatting", "developer-tools-practicum", "bash-foundations-practicum"] as const;
type TerminalLesson = typeof TERMINAL_LESSONS[number];
type LocaleText = { en: string; ru: string };
type Entry = { kind: "directory" } | { kind: "file"; text: string };
type Commit = { id: string; parent: string|null; message: string; files: Record<string,string> };
type Repository = { root:string; branch:string; branches:Record<string,string|null>; staged:Record<string,string>; commits:Commit[] };
export type TerminalState = { lesson:TerminalLesson; cwd:string; files:Record<string,Entry>; repo:Repository|null; evidence:string[] };
export type TerminalResult = { state:TerminalState; output:string; success:boolean };
export type TerminalGoal = { id:string; title:LocaleText; hint:LocaleText; check:(state:TerminalState)=>boolean };
export const MAX_TERMINAL_COMMAND = 512;
const MAX_ENTRIES=100, MAX_FILE=8192, MAX_TOTAL=32*1024, MAX_COMMITS=20;
const HOME="/home/student";
const LOG="ok load\nerror parse\nok transform\nwarning retry\nok export\n";
const EVENTS_LOG="allowed guest-01 portal\ndenied guest-02 finance\nallowed operator-01 portal\ndenied guest-03 archive\n";
const DENIED_LOG="denied guest-02 finance\ndenied guest-03 archive\n";
const OK_LOG="ok load\nok transform\nok export\n";
const text=(en:string,ru:string):LocaleText=>({en,ru});
const own=(object:object,key:string)=>Object.hasOwn(object,key);
const fail=(message:string):never=>{throw new Error(message)};
export function hasTerminalPractice(id:string):id is TerminalLesson {
  return (TERMINAL_LESSONS as readonly string[]).includes(id);
}
function initialFiles():Record<string,Entry>{
  return {"/":{kind:"directory"},"/home":{kind:"directory"},[HOME]:{kind:"directory"}};
}
export function createTerminalState(lesson:TerminalLesson):TerminalState {
  const files=initialFiles();
  if(lesson==="developer-tools-pipeline") files[HOME+"/sample.log"]={kind:"file",text:LOG};
  if(lesson==="developer-tools-practicum") files[HOME+"/events.log"]={kind:"file",text:"accepted load\nrejected parse\naccepted clean\naccepted train\nrejected validation\naccepted save\n"};
  if(lesson==="bash-foundations-practicum") files[HOME+"/quality.log"]={kind:"file",text:"PASS format\nFAIL schema\nPASS integrity\nWARN missing\nPASS tests\nFAIL fields\n"};
  if(lesson==="linux-log-filter") files[HOME+"/events.log"]={kind:"file",text:EVENTS_LOG};
  return {lesson,cwd:HOME,files,repo:null,evidence:[]};
}
function pathOf(cwd:string,value:string):string {
  if(!value||value.length>180||value.includes("\0")||/[\r\n]/.test(value)) fail("Invalid or oversized path.");
  const normalized=value==="~"?HOME:value.startsWith("~/")?HOME+value.slice(1):value;
  const absolute=normalized.startsWith("/")?normalized:cwd+"/"+normalized;
  const parts:string[]=[];
  for(const p of absolute.split("/")) {
    if(!p||p===".") continue;
    if(p===".."){parts.pop();continue}
    if(p.length>64) fail("A path component is too long.");
    if(["__proto__","prototype","constructor"].includes(p))fail("Reserved path component in this teaching simulator.");
    parts.push(p);
  }
  const result="/"+parts.join("/");
  if(result.length>200) fail("Path is too long.");
  return result;
}
const parent=(path:string)=>path.slice(0,path.lastIndexOf("/"))||"/";
const basename=(path:string)=>path.split("/").at(-1)||"/";
function dir(state:TerminalState,path:string) {return state.files[path]?.kind==="directory"}
function content(state:TerminalState,path:string){
  const f=state.files[path];
  if(f?.kind!=="file") return fail("No such regular file: "+path);
  return f.text;
}
function writable(path:string){if(path!==HOME&&!path.startsWith(HOME+"/")) fail("This teaching filesystem permits writing only under "+HOME);}
function ensureLimit(state:TerminalState){
  const entries=Object.values(state.files);
  if(entries.length>MAX_ENTRIES||entries.reduce((sum,e)=>sum+(e.kind==="file"?e.text.length:0),0)>MAX_TOTAL) fail("Virtual filesystem size limit reached.");
}
function write(state:TerminalState,path:string,value:string){
  writable(path);
  if(value.length>MAX_FILE) fail("Virtual file exceeds 8 KiB character limit.");
  if(!dir(state,parent(path))) fail("Parent directory does not exist: "+parent(path));
  if(dir(state,path)) fail("Is a directory: "+path);
  state.files[path]={kind:"file",text:value};ensureLimit(state);
}
function mkdir(state:TerminalState,path:string,recursive:boolean){
  writable(path);
  if(own(state.files,path)){
    if(recursive&&dir(state,path))return;
    fail("Path already exists: "+path);
  }
  const base=parent(path);
  if(!dir(state,base)){
    if(recursive&&!own(state.files,base))mkdir(state,base,true);
    else fail("Parent directory does not exist: "+base);
  }
  state.files[path]={kind:"directory"};ensureLimit(state);
}
function note(state:TerminalState,key:string){if(!state.evidence.includes(key))state.evidence=[...state.evidence,key].slice(-100)}
type Token={value:string;operator:boolean};
/** Tokenizes a small, documented shell grammar. Quoting is handled without
 * shell evaluation; expansions, substitutions, globbing and real execution
 * are intentionally absent. */
function tokenize(line:string):Token[]{
  const tokens:Token[]=[];let word="",started=false,quote:"'"|'"'|null=null;
  function flush(){if(started){tokens.push({value:word,operator:false});word="";started=false}}
  for(let i=0;i<line.length;i++){
    const c=line[i];
    if(quote){
      if(c===quote){quote=null;started=true;continue}
      if(c==="\\"&&quote==='"'){
        const following=line[i+1];
        if(following==='"'||following==="\\"){word+=following;i++;continue}
      }
      word+=c;started=true;continue;
    }
    if(c==="'"||c==='"'){quote=c;started=true;continue}
    if(c==="\\"){if(++i>=line.length)fail("Incomplete escape.");word+=line[i];started=true;continue}
    if(c===" "||"\t"===c){flush();continue}
    if(c==="|"||c===">"){flush();tokens.push({value:c,operator:true});continue}
    if("$`;;&<()\n\r".includes(c)||c==="*"||c==="?"||c==="["||c==="]")fail("Shell expansion, command chaining and unsupported operators are disabled in this simulator.");
    word+=c;started=true;
  }
  if(quote) fail("Unclosed quote.");
  flush();return tokens;
}
const isEqual=(a:Record<string,string>,b:Record<string,string>)=>{
  const keys=new Set([...Object.keys(a),...Object.keys(b)]);
  return [...keys].every(k=>own(a,k)&&own(b,k)&&a[k]===b[k]);
};
function repoHead(repo:Repository){return repo.commits.find(c=>c.id===repo.branches[repo.branch])}
function workFiles(state:TerminalState,repo:Repository){
  return Object.fromEntries(Object.entries(state.files).filter(([path,e])=>e.kind==="file"&&path.startsWith(repo.root+"/")).map(([path,e])=>[path.slice(repo.root.length+1),(e as {kind:"file";text:string}).text]));
}
function diff(a:Record<string,string>,b:Record<string,string>){
  let result="";
  for(const k of [...new Set([...Object.keys(a),...Object.keys(b)])].sort()){
    if(a[k]===b[k]&&own(a,k)===own(b,k))continue;
    result+="--- "+(own(a,k)?"a/"+k:"/dev/null")+"\n+++ "+(own(b,k)?"b/"+k:"/dev/null")+"\n";
    const lines=(s:string|undefined)=>s===undefined?[]:s.replace(/\n$/,"").split("\n");
    result+=lines(a[k]).map(x=>"-"+x+"\n").join("")+lines(b[k]).map(x=>"+"+x+"\n").join("");
  }
  return result;
}
function changed(a:Record<string,string>,b:Record<string,string>){
  return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]||own(a,k)!==own(b,k)).sort();
}
function git(state:TerminalState,args:string[]):string {
  const [cmd,...rest]=args;
  if(cmd==="init"){
    if(rest.length)fail("Usage: git init");
    if(state.repo)fail("A training repository already exists.");
    writable(state.cwd);
    state.repo={root:state.cwd,branch:"main",branches:{main:null},staged:{},commits:[]};
    return "Initialized virtual Git repository in "+state.cwd+"\n";
  }
  const r=state.repo;
  if(!r||!(state.cwd===r.root||state.cwd.startsWith(r.root+"/")))return fail("fatal: not a virtual Git repository (run git init first)");
  const head=repoHead(r),headFiles=head?.files||{},work=workFiles(state,r);
  if(cmd==="status"&&rest.length===0){
    const staged=changed(headFiles,r.staged), untracked=Object.keys(work).filter(k=>!own(r.staged,k)).sort(), unstaged=changed(r.staged,work).filter(k=>own(r.staged,k));
    return "On branch "+r.branch+"\n"+(head?"":"No commits yet\n")+
      (staged.length?"Changes to be committed:\n"+staged.map(k=>"  "+k+"\n").join(""):"")+
      (unstaged.length?"Changes not staged:\n"+unstaged.map(k=>"  "+k+"\n").join(""):"")+
      (untracked.length?"Untracked files:\n"+untracked.map(k=>"  "+k+"\n").join(""):"")+
      (!staged.length&&!unstaged.length&&!untracked.length?"nothing to commit, working tree clean\n":"");
  }
  if(cmd==="add"&&rest.length===1){
    const selected=pathOf(state.cwd,rest[0]);
    if(selected!==r.root&&!selected.startsWith(r.root+"/"))fail("Path is outside the repository.");
    if(dir(state,selected)){
      const prefix=selected===r.root?"":selected.slice(r.root.length+1)+"/";
      for(const k of Object.keys(r.staged)) if(k.startsWith(prefix)&&!own(work,k))delete r.staged[k];
      for(const [k,v] of Object.entries(work))if(k.startsWith(prefix))r.staged[k]=v;
    }else{
      const key=selected.slice(r.root.length+1);
      if(own(work,key))r.staged[key]=work[key];
      else if(own(r.staged,key))delete r.staged[key];
      else fail("Pathspec did not match any file.");
    }
    return "";
  }
  if(cmd==="diff"&&(rest.length===0||rest.length===1&&rest[0]==="--cached")){
    const staged=rest[0]==="--cached";
    const trackedWork=Object.fromEntries(Object.entries(work).filter(([k])=>own(r.staged,k)));
    const out=diff(staged?headFiles:r.staged,staged?r.staged:trackedWork);
    if(staged&&out)note(state,"git-reviewed-staged");
    return out;
  }
  if(cmd==="commit"&&rest.length===2&&rest[0]==="-m"){
    if(!rest[1].trim()||rest[1].length>100)fail("Supply a nonempty commit message of at most 100 characters.");
    if(isEqual(headFiles,r.staged))fail("nothing staged to commit");
    if(r.commits.length>=MAX_COMMITS)fail("Training commit limit reached.");
    const id="c"+(r.commits.length+1).toString(16).padStart(6,"0");
    r.commits.push({id,parent:head?.id||null,message:rest[1],files:{...r.staged}});
    r.branches[r.branch]=id;
    return "["+r.branch+" "+id+"] "+rest[1]+"\n";
  }
  if(cmd==="log"&&rest.length===1&&rest[0]==="--oneline"){
    let current=head,out="";
    while(current){out+=current.id+" "+current.message+"\n";current=r.commits.find(c=>c.id===current!.parent)}
    if(out)note(state,"git-viewed-log");
    return out||"No commits yet.\n";
  }
  if(cmd==="branch"&&rest.length===0) return Object.keys(r.branches).sort().map(b=>(b===r.branch?"* ":"  ")+b+"\n").join("");
  if(cmd==="switch"&&(rest.length===1||rest.length===2&&rest[0]==="-c")){
    const creating=rest.length===2,branch=rest.at(-1)!;
    if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,30}$/.test(branch))fail("Invalid training branch name.");
    if(creating){
      if(own(r.branches,branch)||Object.keys(r.branches).length>=12)fail("Branch already exists or branch limit reached.");
      if(!head)return fail("Create a first commit before branching in this simulator.");
      r.branches[branch]=head.id;r.branch=branch;return "Switched to a new branch '"+branch+"'\n";
    }
    if(!own(r.branches,branch))fail("Unknown branch.");
    if(!isEqual(headFiles,r.staged)||!isEqual(r.staged,work))fail("Commit or otherwise resolve changes before switching branches in this simulator.");
    const newHead=r.commits.find(c=>c.id===r.branches[branch]),target=newHead?.files||{};
    for(const path of Object.keys(work))delete state.files[r.root+"/"+path];
    for(const [path,value] of Object.entries(target)){
      const dest=r.root+"/"+path; if(!dir(state,parent(dest)))mkdir(state,parent(dest),true);
      write(state,dest,value);
    }
    r.branch=branch;r.staged={...target};return "Switched to branch '"+branch+"'\n";
  }
  return fail("Unsupported git operation. Use init, status, add, diff [--cached], commit -m, log --oneline, branch or switch [-c].");
}
function printf(args:string[]){
  if(!args.length)fail('Usage: printf "text\\n"');
  const format=args[0],data=args.slice(1);let result="",i=0;
  for(let pos=0;pos<format.length;pos++){
    const c=format[pos];
    if(c==="\\"){
      const n=format[++pos];if(n==="n")result+="\n";else if(n==="t")result+="\t";else if(n==="\\")result+="\\";else fail("Supported printf escapes: \\n, \\t, \\\\.");
    }else if(c==="%"){
      const n=format[++pos];if(n==="%")result+="%";else if(n==="s")result+=data[i++]??"";else fail("Only %s and %% are supported in this simulator.");
    }else result+=c;
  }
  if(i<data.length)fail("Too many printf arguments.");
  return result;
}
function execute(state:TerminalState,argv:string[],input:string|null,pipeline:boolean,redirected:boolean):string{
  const [cmd,...args]=argv;
  const path=(s:string)=>pathOf(state.cwd,s);
  const readInput=(files:string[])=>{
    if(files.length)return files.map(f=>content(state,path(f))).join("");
    if(input!==null)return input;
    return fail("Supply a file or pipeline input.");
  };
  if(!cmd)fail("Empty command.");
  if((pipeline||redirected)&&["cd","mkdir","git"].includes(cmd))fail("Only read/text commands may be piped or redirected.");
  if(cmd==="pwd"&&args.length===0){note(state,"shell-pwd");return state.cwd+"\n"}
  if(cmd==="ls"){
    const flags=args.filter(a=>a.startsWith("-"));let paths=args.filter(a=>!a.startsWith("-"));
    if(flags.some(a=>!["-a","-l","-la","-al"].includes(a))||paths.length>1)fail("Usage: ls [-a|-l|-la] [directory]");
    const target=path(paths[0]||".");
    if(!own(state.files,target))fail("No such path: "+target);
    const all=flags.some(f=>f.includes("a")),long=flags.some(f=>f.includes("l"));
    const children=dir(state,target)?Object.keys(state.files).filter(p=>p!==target&&parent(p)===target&&(all||!basename(p).startsWith("."))).sort():[target];
    note(state,"ls:"+target);
    return children.map(p=>long?(dir(state,p)?"d ":"- ")+(dir(state,p)?0:content(state,p).length)+" "+basename(p)+(dir(state,p)?"/":"")+"\n":basename(p)+(dir(state,p)?"/":"")+"\n").join("");
  }
  if(cmd==="cd"&&args.length<=1){const target=path(args[0]||HOME);if(!dir(state,target))fail("No such directory: "+target);state.cwd=target;return ""}
  if(cmd==="mkdir"){
    const recursive=args[0]==="-p";const paths=recursive?args.slice(1):args;
    if(!paths.length||paths.some(p=>p.startsWith("-")))fail("Usage: mkdir [-p] directory");
    for(const p of paths)mkdir(state,path(p),recursive);
    return "";
  }
  if(cmd==="printf")return printf(args);
  if(cmd==="echo")return args.join(" ")+"\n";
  if(cmd==="cat"){
    if(args.some(a=>a.startsWith("-")))fail("Usage: cat [file]");
    for(const f of args)note(state,"cat:"+path(f));
    return readInput(args);
  }
  if(cmd==="grep"){
    let rest=args,fixed=false;
    if(rest[0]==="-F"){fixed=true;rest=rest.slice(1)}
    if(rest.length<1||rest[0].startsWith("-"))fail("Usage: grep [-F] 'pattern' [file]");
    const pattern=rest[0], source=readInput(rest.slice(1));
    if(!fixed&&/[.*+?()[\]{}$|\\]/.test(pattern))fail("Only literal text and a leading ^ prefix are supported; use -F for literal matching.");
    const lines=source.split("\n");if(lines.at(-1)==="")lines.pop();
    return lines.filter(line=>!fixed&&pattern.startsWith("^")?line.startsWith(pattern.slice(1)):line.includes(pattern)).map(line=>line+"\n").join("");
  }
  if(cmd==="wc"&&args[0]==="-l"&&args.length<=2){
    const data=readInput(args.slice(1));
    return String((data.match(/\n/g)||[]).length)+(args[1]?" "+args[1]:"")+"\n";
  }
  if(cmd==="git")return git(state,args);
  return fail("Unsupported teaching command: "+cmd+". Type help to see the allowed commands.");
}
export function runTerminalCommand(previous:TerminalState,line:string):TerminalResult{
  if(!line.trim())return {state:previous,output:"",success:true};
  if(line.length>MAX_TERMINAL_COMMAND)return {state:previous,output:"Command exceeds 512 characters.\n",success:false};
  if(line.trim()==="help")return {state:previous,output:"pwd · ls [-la] · cd · mkdir [-p] · cat · printf · echo · grep [-F] · wc -l\nPipes | and output redirection > for text commands.\nGit: init, status, add, diff [--cached], commit -m, log --oneline, branch, switch [-c].\nNo host filesystem, network, expansions or unrestricted shell.\n",success:true};
  const state=structuredClone(previous);
  try{
    const tokens=tokenize(line);
    let target:string|null=null;
    const redir=tokens.findIndex(t=>t.operator&&t.value===">");
    if(redir>=0){
      if(tokens.length!==redir+2||tokens[redir+1].operator)fail("Output redirection requires exactly one filename at the end.");
      target=pathOf(state.cwd,tokens[redir+1].value);tokens.splice(redir);
    }
    const segments:string[][]=[[]];
    for(const token of tokens){
      if(token.operator){
        if(token.value!=="|"||!segments.at(-1)!.length||segments.length>=4)fail("Invalid pipeline; up to four commands are permitted.");
        segments.push([]);
      }else segments.at(-1)!.push(token.value);
    }
    if(segments.some(s=>!s.length))fail("Incomplete command.");
    let output:string|null=null;
    let realFiltered=false, deniedFiltered=false;
    for(let i=0;i<segments.length;i++){
      const argv=segments[i],input=output;
      output=execute(state,argv,input,segments.length>1,target!==null);
      const sampleSource=argv[0]==="grep"&&argv.slice(argv[1]==="-F"?3:2).some(a=>pathOf(state.cwd,a)===HOME+"/sample.log");
      const samplePipe=i>0&&segments[i-1][0]==="cat"&&segments[i-1].slice(1).some(a=>pathOf(state.cwd,a)===HOME+"/sample.log");
      if(argv[0]==="grep"&&output===OK_LOG&&(sampleSource||samplePipe&&input===LOG)){
        realFiltered=true;note(state,"pipeline-filter");
      }
      const eventSource=argv[0]==="grep"&&argv.slice(argv[1]==="-F"?3:2).some(a=>pathOf(state.cwd,a)===HOME+"/events.log");
      const eventPipe=i>0&&segments[i-1][0]==="cat"&&segments[i-1].slice(1).some(a=>pathOf(state.cwd,a)===HOME+"/events.log");
      if(argv[0]==="grep"&&output===DENIED_LOG&&(eventSource||eventPipe&&input===EVENTS_LOG)){deniedFiltered=true;note(state,"events-filter")}
      const deniedPipe=i>0&&segments[i-1][0]==="cat"&&segments[i-1].slice(1).some(a=>pathOf(state.cwd,a)===HOME+"/denied.log");
      if(argv[0]==="wc"&&output==="2\n"&&input===DENIED_LOG&&(deniedFiltered||deniedPipe&&state.evidence.includes("events-filter")))note(state,"events-count");
      const successfulPipe=i>0&&segments[i-1][0]==="cat"&&segments[i-1].slice(1).some(a=>pathOf(state.cwd,a)===HOME+"/successful.log");
      if(argv[0]==="wc"&&output==="3\n"&&input===OK_LOG&&(realFiltered||successfulPipe))note(state,"pipeline-count");
    }
    output=output??"";
    if(target!==null){write(state,target,output);output=""}
    return {state,output:output.slice(0,8192),success:true};
  }catch(error){return {state:previous,output:(error instanceof Error?error.message:"Invalid command.")+"\n",success:false}}
}
const file=(s:TerminalState,path:string,value:string)=>s.files[path]?.kind==="file"&&(s.files[path] as {kind:"file";text:string}).text===value;
const shellGoals:TerminalGoal[]=[
  {id:"inspect",title:text("Print the current directory.","Напечатайте текущий каталог."),hint:text("Enter pwd and read the path.","Введите pwd и прочитайте путь."),check:s=>s.evidence.includes("shell-pwd")},
  {id:"directory",title:text("Create sec-lab under your home directory and enter it.","Создайте sec-lab в домашнем каталоге и войдите в неё."),hint:text("mkdir sec-lab, then cd sec-lab.","mkdir sec-lab, затем cd sec-lab."),check:s=>dir(s,HOME+"/sec-lab")&&s.cwd===HOME+"/sec-lab"},
  {id:"write",title:text('Create README.txt containing the line "study".','Создайте README.txt со строкой «study».'),hint:text('printf "study\\n" > README.txt','printf "study\\n" > README.txt'),check:s=>file(s,HOME+"/sec-lab/README.txt","study\n")},
  {id:"read",title:text("List the new directory and read README.txt.","Перечислите содержимое каталога и прочитайте README.txt."),hint:text("Run ls, then cat README.txt.","Выполните ls, затем cat README.txt."),check:s=>s.evidence.includes("ls:"+HOME+"/sec-lab")&&s.evidence.includes("cat:"+HOME+"/sec-lab/README.txt")},
];
const pipelineGoals:TerminalGoal[]=[
  {id:"preview",title:text("Read the existing sample.log file.","Прочитайте существующий файл sample.log."),hint:text("cat sample.log displays its contents.","cat sample.log выводит содержимое."),check:s=>s.evidence.includes("cat:"+HOME+"/sample.log")},
  {id:"filter",title:text("Filter lines beginning with 'ok ' into successful.log.","Отфильтруйте строки, начинающиеся с 'ok ', в successful.log."),hint:text('grep "^ok " sample.log > successful.log','grep "^ok " sample.log > successful.log'),check:s=>file(s,HOME+"/successful.log",OK_LOG)&&s.evidence.includes("pipeline-filter")},
  {id:"pipe",title:text("Use a pipe and wc -l to count successful lines; save the count into count.txt.","Используйте конвейер и wc -l для подсчёта успешных строк; сохраните число в count.txt."),hint:text("cat successful.log | wc -l > count.txt","cat successful.log | wc -l > count.txt"),check:s=>file(s,HOME+"/count.txt","3\n")&&s.evidence.includes("pipeline-count")},
  {id:"readcount",title:text("Read count.txt to inspect the final result.","Прочитайте count.txt и изучите итог."),hint:text("cat count.txt","cat count.txt"),check:s=>s.evidence.includes("cat:"+HOME+"/count.txt")},
];
const gitGoals:TerminalGoal[]=[
  {id:"init",title:text("Initialize a virtual Git repository in your home directory.","Инициализируйте виртуальный Git-репозиторий в домашнем каталоге."),hint:text("git init","git init"),check:s=>s.repo?.root===HOME},
  {id:"first",title:text('Commit README.md containing exactly the line "first" on main.','Сделайте коммит README.md со строкой «first» на main.'),hint:text('printf "first\\n" > README.md; use separate commands git add README.md, git diff --cached, git commit -m "Initial note".','printf "first\\n" > README.md; отдельными командами git add README.md, git diff --cached, git commit -m "Initial note".'),check:s=>!!s.repo?.commits.some(c=>c.id===s.repo!.branches.main&&c.files["README.md"]==="first\n")},
  {id:"branch",title:text("Create and switch to a branch named experiment.","Создайте ветку experiment и переключитесь на неё."),hint:text("git switch -c experiment","git switch -c experiment"),check:s=>s.repo?.branch==="experiment"},
  {id:"second",title:text('On experiment, change README.md to the line "second", stage and commit the change.','На experiment замените README.md строкой «second», добавьте в индекс и сделайте коммит.'),hint:text('printf "second\\n" > README.md, then git add README.md and git commit -m "Update note".','printf "second\\n" > README.md, затем git add README.md и git commit -m "Update note".'),check:s=>{
    const r=s.repo;if(!r)return false;
    const h=r.commits.find(c=>c.id===r.branches.experiment);
    return !!h&&h.parent===r.branches.main&&h.files["README.md"]==="second\n"&&isEqual(h.files,r.staged)&&isEqual(r.staged,workFiles(s,r));
  }},
  {id:"review",title:text("Inspect a nonempty staged diff and view commit history.","Изучите непустой staged diff и историю коммитов."),hint:text("Run git diff --cached before committing; run git log --oneline on experiment afterwards.","Выполните git diff --cached перед коммитом; после — git log --oneline на experiment."),check:s=>s.evidence.includes("git-reviewed-staged")&&s.evidence.includes("git-viewed-log")},
];
const linuxPathGoals:TerminalGoal[]=[
 {id:"inspect",title:text("Print and list your home directory.","Выведите путь и содержимое домашнего каталога."),hint:text("Run pwd and ls.","Выполните pwd и ls."),check:s=>s.evidence.includes("shell-pwd")&&s.evidence.includes("ls:"+HOME)},
 {id:"dir",title:text("Create and enter reports.","Создайте каталог reports и перейдите в него."),hint:text("mkdir reports, then cd reports.","mkdir reports, затем cd reports."),check:s=>dir(s,HOME+"/reports")&&s.cwd===HOME+"/reports"},
 {id:"note",title:text("Write the line inventory into notes.txt.","Запишите строку inventory в notes.txt."),hint:text('echo inventory > notes.txt','echo inventory > notes.txt'),check:s=>file(s,HOME+"/reports/notes.txt","inventory\n")},
 {id:"read",title:text("Read the note back.","Прочитайте сохранённую заметку."),hint:text("cat notes.txt","cat notes.txt"),check:s=>s.evidence.includes("cat:"+HOME+"/reports/notes.txt")},
];
const linuxLogGoals:TerminalGoal[]=[
 {id:"read",title:text("Inspect events.log.","Прочитайте events.log."),hint:text("cat events.log","cat events.log"),check:s=>s.evidence.includes("cat:"+HOME+"/events.log")&&file(s,HOME+"/events.log",EVENTS_LOG)},
 {id:"filter",title:text("Save lines beginning with denied to denied.log.","Сохраните строки, начинающиеся с denied, в denied.log."),hint:text('grep "^denied " events.log > denied.log','grep "^denied " events.log > denied.log'),check:s=>file(s,HOME+"/denied.log",DENIED_LOG)&&s.evidence.includes("events-filter")},
 {id:"count",title:text("Count the filtered lines using a pipeline and save the count to count.txt.","Посчитайте отобранные строки конвейером и сохраните число в count.txt."),hint:text("cat denied.log | wc -l > count.txt","cat denied.log | wc -l > count.txt"),check:s=>file(s,HOME+"/count.txt","2\n")&&s.evidence.includes("events-count")},
 {id:"review",title:text("Read count.txt.","Прочитайте count.txt."),hint:text("cat count.txt","cat count.txt"),check:s=>s.evidence.includes("cat:"+HOME+"/count.txt")},
];
const bashFormatGoals:TerminalGoal[]=[
 {id:"inspect",title:text("Print and list the current directory.","Выведите путь и содержимое каталога."),hint:text("Run pwd and ls.","Выполните pwd и ls."),check:s=>s.evidence.includes("shell-pwd")&&s.evidence.includes("ls:"+HOME)},
 {id:"directory",title:text("Create and enter the directory daily reports.","Создайте каталог daily reports и перейдите в него."),hint:text('mkdir "daily reports", then cd "daily reports".','mkdir "daily reports", затем cd "daily reports".'),check:s=>dir(s,HOME+"/daily reports")&&s.cwd===HOME+"/daily reports"},
 {id:"format",title:text("Write two lines into summary.txt: Inventory Report and Status: ready.","Запишите в summary.txt две строки: Inventory Report и Status: ready."),hint:text('printf "%s\\n%s\\n" "Inventory Report" "Status: ready" > summary.txt','printf "%s\\n%s\\n" "Inventory Report" "Status: ready" > summary.txt'),check:s=>file(s,HOME+"/daily reports/summary.txt","Inventory Report\nStatus: ready\n")},
 {id:"read",title:text("Read summary.txt.","Прочитайте summary.txt."),hint:text("cat summary.txt","cat summary.txt"),check:s=>s.evidence.includes("cat:"+HOME+"/daily reports/summary.txt")},
];
const reportPath=HOME+"/report",acceptedReport="accepted load\naccepted clean\naccepted train\naccepted save\n";
const reportGoals:TerminalGoal[]=[
 {id:"directory",title:text("Create the report directory and enter it.","Создайте каталог report и перейдите в него."),hint:text("mkdir report, then cd report","mkdir report, затем cd report"),check:s=>s.files[reportPath]?.kind==="directory"},
 {id:"filter",title:text("Save the accepted records from the original log to accepted.log.","Сохраните принятые записи исходного журнала в accepted.log."),hint:text("From report, use grep with a literal prefix and ../events.log, redirect to accepted.log.","В report используйте grep для строк с префиксом accepted из ../events.log, перенаправив результат в accepted.log."),check:s=>file(s,reportPath+"/accepted.log",acceptedReport)&&file(s,HOME+"/events.log","accepted load\nrejected parse\naccepted clean\naccepted train\nrejected validation\naccepted save\n")},
 {id:"count",title:text("Count accepted lines and inspect the saved result.","Подсчитайте принятые строки и прочитайте результат."),hint:text("cat accepted.log | wc -l > count.txt; then read count.txt with a separate command.","cat accepted.log | wc -l > count.txt; отдельной командой прочитайте count.txt."),check:s=>file(s,reportPath+"/count.txt","4\n")&&s.evidence.includes("cat:"+reportPath+"/count.txt")},
 {id:"initial",title:text("Initialize Git in report; stage and commit both output files on main.","Инициализируйте Git в report; добавьте и закоммитьте оба выходных файла на main."),hint:text("git init; git add accepted.log; git add count.txt; inspect git diff --cached; then commit.","git init; git add accepted.log; git add count.txt; проверьте git diff --cached и выполните commit отдельными командами."),check:s=>{const r=s.repo;const c=r?.commits.find(x=>x.id===r.branches.main);return r?.root===reportPath&&c?.files["accepted.log"]===acceptedReport&&c.files["count.txt"]==="4\n"}},
 {id:"branch",title:text("On experiment, commit a nonempty notes.txt describing the filter; inspect Git history.","В ветке experiment закоммитьте непустой notes.txt с описанием фильтра; проверьте историю Git."),hint:text("git switch -c experiment; write notes.txt, stage it, inspect diff, commit and use git log --oneline.","git switch -c experiment; запишите notes.txt, добавьте его, проверьте diff, закоммитьте и выполните git log --oneline."),check:s=>{const r=s.repo,head=r?.commits.find(c=>c.id===r.branches.experiment);return Boolean(r?.branch==="experiment"&&head?.parent===r.branches.main&&head?.files["notes.txt"]?.trim()&&isEqual(head.files,r.staged)&&isEqual(r.staged,workFiles(s,r))&&s.evidence.includes("git-viewed-log"))}},
];
const summaryPath=HOME+"/summary",failures="FAIL schema\nFAIL fields\n";
const bashPracticumGoals:TerminalGoal[]=[
 {id:"summarydir",title:text("Create the summary directory.","Создайте каталог summary."),hint:text("mkdir summary","mkdir summary"),check:s=>s.files[summaryPath]?.kind==="directory"},
 {id:"summaryfilter",title:text("Save FAIL lines to summary/failures.txt without changing quality.log.","Сохраните строки FAIL в summary/failures.txt, не изменяя quality.log."),hint:text("Filter quality.log with grep, redirect to the specified file.","Отфильтруйте quality.log командой grep, перенаправьте вывод в заданный файл."),check:s=>file(s,summaryPath+"/failures.txt",failures)&&file(s,HOME+"/quality.log","PASS format\nFAIL schema\nPASS integrity\nWARN missing\nPASS tests\nFAIL fields\n")},
 {id:"summarycount",title:text("Count failed rows into summary/failures-count.txt and read it.","Подсчитайте строки FAIL в summary/failures-count.txt и прочитайте результат."),hint:text("Pipe reading failures.txt into wc -l, then read the result.","Передайте содержимое failures.txt в wc -l через конвейер, затем прочитайте результат."),check:s=>file(s,summaryPath+"/failures-count.txt","2\n")&&s.evidence.includes("cat:"+summaryPath+"/failures-count.txt")},
];
export function terminalGoals(lesson:TerminalLesson):TerminalGoal[]{
  if(lesson==="developer-tools-practicum")return reportGoals;
  if(lesson==="bash-foundations-practicum")return bashPracticumGoals;
 if(lesson==="bash-formatting")return bashFormatGoals;
  if(lesson==="linux-paths")return linuxPathGoals;
  if(lesson==="linux-log-filter")return linuxLogGoals;
  return lesson==="developer-tools-shell"?shellGoals:lesson==="developer-tools-pipeline"?pipelineGoals:gitGoals;
}
export function terminalScore(state:TerminalState){
  const goals=terminalGoals(state.lesson);
  return {passed:goals.filter(g=>g.check(state)).length,total:goals.length};
}
