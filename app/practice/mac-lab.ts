type TrainingMacRecord={id:string;message:string;tag:string};
const preparedKey='sadsol-training-mac-key-do-not-use-in-production';
const readyTag='f842eee6627515167be6af923e8a70f8b76686c2cb43ca6bedb801fd57c3313d';
const reviewedTag='7b922d47f97e269bc9f9627a635b9642bf14eb3c4c7451533f72330f44cddb14';
export const macRecords:TrainingMacRecord[]=[
 {id:'M1',message:'report: ready',tag:readyTag},
 {id:'M2',message:'report: Ready',tag:readyTag},
 {id:'M3',message:'report: reviewed',tag:readyTag},
 {id:'M4',message:'report: reviewed',tag:reviewedTag},
];
export async function verifyRecord(r:TrainingMacRecord):Promise<boolean>{
 if(!/^[a-f0-9]{64}$/.test(r.tag)||r.message.length>200)return false;
 const bytes=new Uint8Array(r.tag.match(/../g)!.map(s=>Number.parseInt(s,16)));
 const text=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',text.encode(preparedKey),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 return crypto.subtle.verify('HMAC',key,bytes,text.encode(r.message));
}
export async function gradeMac(answers:readonly string[]){
 const results=await Promise.all(macRecords.map(verifyRecord));
 const rows=results.map((value,i)=>({expected:value?'valid':'invalid',correct:answers[i]===(value?'valid':'invalid')}));
 const score=rows.filter(x=>x.correct).length;return {rows,score,passed:score===4&&answers.length===4};
}
