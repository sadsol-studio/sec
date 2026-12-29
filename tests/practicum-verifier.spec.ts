import {test,expect} from '@playwright/test';
import {evaluateReport,parsePredictionCsv,makeNotebook} from '../app/practice/practicum-verifier';
const label={ru:'Проверка',en:'Check'};
const v={lessonId:'model-practicum',mode:'local' as const,title:label,instructions:label,starter:'pred=[]',validator:'results={}; evidence={}',rules:[{id:'loss',label,kind:'range' as const,min:0,max:1},{id:'split',label,kind:'disjoint' as const,left:'train',right:'val'},{id:'mse',label,kind:'mse' as const,actual:'truth',predicted:'predict',metric:'loss',tolerance:0.0001}]};
const report={lessonId:v.lessonId,version:1,results:{loss:.5},evidence:{train:[1,2],val:[3,4],truth:[1,2],predict:[1,3]}};
test('recomputes measured error and rejects wrong lesson and overlapping splits',()=>{
 expect(evaluateReport(v,report).every(x=>x.passed)).toBe(true);
 expect(evaluateReport(v,{...report,results:{loss:.1}}).every(x=>x.passed)).toBe(false);
 expect(evaluateReport(v,{...report,evidence:{...report.evidence,val:[2,4]}}).every(x=>x.passed)).toBe(false);
 expect(()=>evaluateReport(v,{...report,lessonId:'other'})).toThrow();
 });
test('CSV rejects duplicate identifiers and nonfinite predictions',()=>{
 const cfg={idColumn:'id',actualColumn:'actual',predictedColumn:'prediction',metric:'mse' as const,ruleId:'loss',minRows:2};
 expect(parsePredictionCsv('id,actual,prediction\n1,1,1\n2,2,3\n',cfg).metric).toBe(.5);
 expect(()=>parsePredictionCsv('id,actual,prediction\n1,1,1\n1,2,3',cfg)).toThrow();
 expect(()=>parsePredictionCsv('id,actual,prediction\n1,1,NaN\n2,2,3',cfg)).toThrow();
 });
test('notebook contains assignment and an actual report exporter',()=>{
 const nb=makeNotebook(v,'ru');
 expect(nb.cells.length).toBeGreaterThanOrEqual(4);
 expect(nb.cells.at(-1)?.source.join('')).toContain('model-practicum-result.json');
});
