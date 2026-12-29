export type EvidenceStatus='unassessed'|'knowledge'|'assisted'|'practice'|'verified';
type Evidence={independent:boolean;assisted:boolean};
export function assessPracticeEvidence(knowledge:boolean,main:Evidence,alternate:Evidence,supplemental:readonly Evidence[]):EvidenceStatus{
 const primaryComplete=main.independent||main.assisted||alternate.independent||alternate.assisted;
 const supplementalComplete=supplemental.every(v=>v.independent||v.assisted);
 const independent=[main,alternate,...supplemental].some(v=>v.independent);
 const assisted=[main,alternate,...supplemental].some(v=>v.assisted);
 if(knowledge&&primaryComplete&&supplementalComplete&&independent)return 'verified';
 return independent?'practice':assisted?'assisted':knowledge?'knowledge':'unassessed';
}
