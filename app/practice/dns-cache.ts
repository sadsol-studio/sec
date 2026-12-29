export type DnsAnswer='X'|'Y';
export type CacheResult={time:number;answer:DnsAnswer;origin:'cache'|'source';expires:number};
export function evaluateDnsCache(received:number,ttl:number,change:number,queries:readonly number[]):CacheResult[]{
 if(!Number.isSafeInteger(received)||received<0||!Number.isSafeInteger(ttl)||ttl<=0||!Number.isSafeInteger(change)||change<0||queries.some((x,i)=>!Number.isSafeInteger(x)||x<received||(i>0&&x<queries[i-1])))throw new Error('Invalid timeline');
 let answer:DnsAnswer=received<change?'X':'Y',expires=received+ttl;
 return queries.map(time=>{
   const origin=time>=expires?'source':'cache';
   if(origin==='source'){answer=time<change?'X':'Y';expires=time+ttl;}
   return {time,answer,origin,expires};
 });
}
export function checkDnsPrediction(expected:readonly CacheResult[],predicted:readonly string[]){
 const results=expected.map((x,i)=>({...x,correct:predicted[i]===x.answer}));
 return {results,passed:predicted.length===expected.length&&results.every(x=>x.correct)};
}
