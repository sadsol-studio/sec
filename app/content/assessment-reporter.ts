// Laboratory components report only local assessment outcomes; never execute
// actions or send laboratory contents outside the learner's progress store.
export type AssessmentReporter=(part:string,result:'pass'|'fail'|'reveal')=>void;
