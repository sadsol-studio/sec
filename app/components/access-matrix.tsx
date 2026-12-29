import type {AssessmentReporter} from "../content/assessment-reporter";
import {useState} from 'react';
import {roles,actions,gradeAccess,type Grant} from '../practice/access-matrix';
import type {Locale} from '../content/course-schema';
import './access-matrix.css';
export function AccessMatrix({locale,onAssess}:{locale:Locale;onAssess?:AssessmentReporter}){
 const ru=locale==='ru', [grants,setGrants]=useState<Grant[]>([]),[submitted,setSubmitted]=useState(false);
 const role={learner:ru?'Ученик':'Learner',editor:ru?'Редактор':'Editor',operator:ru?'Оператор':'Operator'};
 const action={read:ru?'Чтение':'Read',draft:ru?'Черновик':'Draft',publish:ru?'Публикация':'Publish',manage:ru?'Аккаунты':'Accounts'};
 const grade=gradeAccess(grants);
 return <section className="plain-panel access-matrix"><h2>{ru?'Матрица доступа':'Access matrix'}</h2><p>{ru?'Ученик читает опубликованные уроки. Редактор читает, создаёт черновики и публикует уроки. Оператор управляет аккаунтами; доступа к урокам по своей роли у него нет. Разрешите только необходимые действия.':'Learners read published lessons. Editors read, draft and publish lessons. Operators manage accounts; their role does not require lessons. Grant only required actions.'}</p>
 <div className="access-table-wrapper"><table><thead><tr><th>{ru?'Роль':'Role'}</th>{actions.map(a=><th key={a} scope="col">{action[a]}</th>)}</tr></thead><tbody>{roles.map(r=><tr key={r}><th scope="row">{role[r]}</th>{actions.map(a=>{const id:Grant=`${r}:${a}`;const result=grade.results.find(x=>x.id===id)!;return <td key={id} data-verified={submitted?String(result.correct):undefined}><label><input type="checkbox" checked={grants.includes(id)} aria-label={`${role[r]}: ${action[a]}`} onChange={()=>{setGrants(g=>g.includes(id)?g.filter(x=>x!==id):[...g,id]);setSubmitted(false)}}/>{submitted&&<span aria-hidden="true">{result.correct?'✓':'×'}</span>}</label></td>})}</tr>)}</tbody></table></div>
 <div className="security-lab-actions"><button className="button primary" onClick={()=>{setSubmitted(true);onAssess?.("lab",grade.passed?"pass":"fail")}}>{ru?'Проверить доступ':'Check access'}</button><button className="button secondary" onClick={()=>{setGrants([]);setSubmitted(false)}}>{ru?'Сбросить':'Reset'}</button></div>
 {submitted&&<div role="status" className="security-lab-result" data-passed={grade.passed}><strong>{grade.results.filter(r=>r.correct).length} / {grade.results.length}</strong> {grade.passed?(ru?'Все требования соблюдены':'All requirements met'):(ru?'Сопоставьте отмеченные ячейки с требованиями':'Compare marked cells with the requirements')}</div>}</section>
}
