export type Component={name:string;version:string;origin:string};
export const inventory:readonly Component[]=[
 {name:'training-api',version:'2.1.0',origin:'approved-cache'},
 {name:'training-ui',version:'1.4.2',origin:'approved-cache'},
 {name:'training-parser',version:'3.0.1',origin:'approved-cache'},
 {name:'training-render',version:'4.2.0',origin:'approved-cache'},
];
export type ReviewStatus='verified'|'missing'|'mismatch'|'unapproved'|'duplicate'|'unexpected';
export function reviewInventory(rows:readonly Component[]){
 const results:{name:string;status:ReviewStatus}[]=inventory.map(x=>{
   const matches=rows.filter(r=>r.name===x.name);
   const r=matches[0];
   return {name:x.name,status:matches.length>1?'duplicate':!r?'missing':r.version!==x.version?'mismatch':r.origin!==x.origin?'unapproved':'verified'};
 });
 for(const r of rows) if(!inventory.some(x=>x.name===r.name))results.push({name:r.name,status:'unexpected'});
 return {results,passed:results.every(x=>x.status==='verified')};
}
