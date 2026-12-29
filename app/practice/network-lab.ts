export type Zone='office'|'application'|'database'|'administration';
export type Service='https'|'sql'|'maintenance';
export type Flow={source:Zone;destination:Zone;service:Service};
export type Rule=Flow&{action:'allow'|'deny'};
export function parseIPv4(value:string):number|null{const parts=value.split('.');if(parts.length!==4||parts.some(p=>!/^\d{1,3}$/.test(p)||Number(p)>255))return null;return parts.reduce((n,p)=>n*256+Number(p),0);}
export function inSubnet(address:string,subnet:string):boolean{const parts=subnet.split('/');if(parts.length!==2||!/^\d{1,2}$/.test(parts[1]))return false;const ip=parseIPv4(address),base=parseIPv4(parts[0]),length=Number(parts[1]);if(ip===null||base===null||length>32)return false;const span=2**(32-length);return Math.floor(ip/span)===Math.floor(base/span);}
export const requiredFlows:Flow[]=[{source:'office',destination:'application',service:'https'},{source:'application',destination:'database',service:'sql'},{source:'administration',destination:'application',service:'maintenance'}];
export const blockedFlows:Flow[]=[{source:'office',destination:'database',service:'sql'},{source:'office',destination:'administration',service:'maintenance'},{source:'database',destination:'office',service:'https'}];
export const defaultRules:Rule[]=requiredFlows.map(f=>({...f,action:'allow'}));
export function decideFlow(rules:Rule[],flow:Flow){const index=rules.findIndex(r=>r.source===flow.source&&r.destination===flow.destination&&r.service===flow.service);return {allowed:index>=0&&rules[index].action==='allow',index};}
export function gradePolicy(rules:Rule[]){const expected=[...requiredFlows.map(f=>({flow:f,expected:true})),...blockedFlows.map(f=>({flow:f,expected:false}))];const results=expected.map(({flow,expected})=>({...flow,expected,actual:decideFlow(rules,flow).allowed}));return {results,passed:results.every(r=>r.expected===r.actual)};}
