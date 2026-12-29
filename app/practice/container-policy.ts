type Status='pass'|'fail'|'unknown';
type Check={container:string;field:string;status:Status};
type Container={name?:unknown;securityContext?:{runAsNonRoot?:unknown;allowPrivilegeEscalation?:unknown;privileged?:unknown;readOnlyRootFilesystem?:unknown};resources?:{limits?:{memory?:unknown}}};
const expected={runAsNonRoot:true,allowPrivilegeEscalation:false,privileged:false,readOnlyRootFilesystem:true};
export const policyExample={apiVersion:'v1',kind:'Pod',metadata:{name:'training-portal'},spec:{containers:[{name:'web',image:'training-web:1.0',securityContext:{...expected},resources:{limits:{memory:'256Mi'}}},{name:'metrics',image:'training-metrics:1.0',securityContext:{...expected},resources:{limits:{memory:'128Mi'}}}]}};
export const policyStarter=structuredClone(policyExample);
policyStarter.spec.containers[0].securityContext.runAsNonRoot=false;
policyStarter.spec.containers[1].securityContext.allowPrivilegeEscalation=true;
export function gradeContainerPolicy(input:unknown){
 const value=input as {kind?:unknown;spec?:{containers?:unknown[]}}|null;
 const containers=Array.isArray(value?.spec?.containers)?value.spec.containers:[];
 const checks:Check[]=[];
 if(value?.kind!=='Pod'||containers.length!==2||!containers.every(c=>c&&typeof c==='object')||new Set(containers.map(c=>(c as Container).name)).size!==2||!['web','metrics'].every(n=>containers.some(c=>(c as Container).name===n)))return {checks,passed:false,valid:false};
 for(const raw of containers){
  const c=raw as Container,name=String(c.name);
  for(const field of Object.keys(expected) as Array<keyof typeof expected>){const v=c.securityContext?.[field];checks.push({container:name,field,status:v===undefined?'unknown':v===expected[field]?'pass':'fail'});}
  const m=c.resources?.limits?.memory;
  checks.push({container:name,field:'resources.limits.memory',status:m===undefined?'unknown':typeof m==='string'&&/^[1-9][0-9]{0,4}Mi$/.test(m)?'pass':'fail'});
 }
 return {checks,passed:checks.length===10&&checks.every(c=>c.status==='pass'),valid:true};
}
