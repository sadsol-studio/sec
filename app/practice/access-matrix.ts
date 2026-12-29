export const roles=['learner','editor','operator'] as const;
export const actions=['read','draft','publish','manage'] as const;
export type Role=typeof roles[number];
export type Action=typeof actions[number];
export type Grant=`${Role}:${Action}`;
export const requiredAccess:Grant[]=['learner:read','editor:read','editor:draft','editor:publish','operator:manage'];
export const accessChecks=roles.flatMap(role=>actions.map(action=>({id:`${role}:${action}` as Grant,role,action,expected:requiredAccess.includes(`${role}:${action}`)})));
export function gradeAccess(grants:readonly string[]){
 const results=accessChecks.map(c=>({...c,allowed:grants.includes(c.id),correct:grants.includes(c.id)===c.expected}));
 return {results,passed:results.every(x=>x.correct)&&grants.every(g=>accessChecks.some(c=>c.id===g))};
}
