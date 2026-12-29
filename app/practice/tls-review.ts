export type CertificateExample={id:string;requested:string;names:string[];today:string;notBefore:string;notAfter:string;trusted:boolean};
export type CertificateCheck='name'|'validity'|'trust';
const sample:CertificateExample={id:'valid',requested:'portal.example',names:['portal.example'],today:'2027-01-12',notBefore:'2027-01-01',notAfter:'2027-02-01',trusted:true};
export const certificateScenarios:CertificateExample[]=[sample,{...sample,id:'name',names:['docs.example']},{...sample,id:'validity',today:'2027-02-02'},{...sample,id:'trust',trusted:false}];
/** Reviews precomputed trust evidence and exact names in fictional examples, not a TLS implementation. */
export function evaluateCertificate(example:CertificateExample){
 const failed:CertificateCheck[]=[];
 if(!example.names.includes(example.requested))failed.push('name');
 if(example.today<example.notBefore||example.today>example.notAfter)failed.push('validity');
 if(!example.trusted)failed.push('trust');
 return {failed,passed:failed.length===0};
}
