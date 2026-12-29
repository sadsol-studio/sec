import type {AssessmentReporter} from "../content/assessment-reporter";
import {useState} from 'react';
import type {Locale} from '../content/course-schema';
import {simulateTransport,gradeTransport,type Loss,type TransportMode} from '../practice/transport-lab';
import './transport-exercise.css';

export function TransportExercise({locale,onAssess}:{locale:Locale;onAssess?:AssessmentReporter}){
 const ru=locale==='ru';
 const [mode,setMode]=useState<TransportMode>('reliable'),[loss,setLoss]=useState<Loss>(2);
 const [predicted,setPredicted]=useState(''),[retries,setRetries]=useState(''),[visible,setVisible]=useState(false),[checked,setChecked]=useState(false);
 const result=simulateTransport(mode,loss);
 const reset=()=>{setVisible(false);setChecked(false);setPredicted('');setRetries('')};
 const words={sent:ru?'Отправка':'Sent',lost:ru?'Потеря':'Lost',retry:ru?'Повтор':'Retry',delivered:ru?'Доставка':'Delivered',ack:ru?'Подтверждение':'Acknowledged'};
 return <section className="plain-panel transport-exercise"><h2>{ru?'Потеря и доставка данных':'Loss and delivery'}</h2>
 <p>{ru?'Отправитель передаёт три пронумерованных фрагмента. В одной модели он ожидает подтверждение каждого фрагмента и повторяет потерянный; в другой автоматического повтора нет. Это упрощённая модель, а не полная реализация TCP.':'A sender transmits three numbered pieces. In one model it waits for each acknowledgement and retries a lost piece; the other has no automatic retry. This is a simplified model, not a full TCP implementation.'}</p>
 <div className="transport-controls"><label>{ru?'Модель доставки':'Delivery model'}<select value={mode} onChange={e=>{setMode(e.target.value as TransportMode);reset()}}><option value="reliable">{ru?'С подтверждениями':'With acknowledgements'}</option><option value="datagram">{ru?'Без подтверждений':'Without acknowledgements'}</option></select></label><label>{ru?'Потерянный фрагмент':'Lost piece'}<select value={loss} onChange={e=>{setLoss(Number(e.target.value) as Loss);reset()}}><option value={0}>{ru?'Нет потерь':'No loss'}</option>{[1,2,3].map(i=><option key={i} value={i}>{i}</option>)}</select></label></div>
 <div className="transport-controls"><label>{ru?'Какие номера получит адресат?':'Which numbers arrive?'}<input value={predicted} maxLength={12} placeholder="1,2,3" onChange={e=>{setPredicted(e.target.value);setChecked(false)}}/></label><label>{ru?'Количество повторов':'Retries'}<input value={retries} maxLength={2} inputMode="numeric" onChange={e=>{setRetries(e.target.value);setChecked(false)}}/></label></div>
 <div className="security-lab-actions"><button className="button primary" disabled={!predicted.trim()||!retries.trim()} onClick={()=>{setChecked(true);setVisible(true);onAssess?.("transport-"+mode,gradeTransport(mode,loss,predicted,retries)?"pass":"fail")}}>{ru?'Проверить прогноз':'Check prediction'}</button><button className="button secondary" onClick={()=>{setVisible(true);setChecked(false);onAssess?.("transport-"+mode,"reveal")}}>{ru?'Показать модель':'Show model'}</button><button className="button secondary" onClick={reset}>{ru?'Сбросить':'Reset'}</button></div>
 {visible&&<><div className="transport-lanes"><strong>{ru?'Отправитель':'Sender'}</strong><strong>{ru?'Получатель':'Receiver'}</strong>{result.frames.map((f,i)=><div className="transport-row" key={i} data-kind={f.kind} style={{animationDelay:`${i*65}ms`}}><span>{f.kind==='ack'?'←':f.kind==='lost'?'×':'→'}</span><span>{words[f.kind]} · {f.sequence}</span></div>)}</div><p>{ru?'Доставлено:':'Delivered:'} <b>{result.received.join(', ')}</b> · {ru?'Повторы:':'Retries:'} <b>{result.frames.filter(f=>f.kind==='retry').length}</b></p></>}
 {checked&&<p role="status" className="security-lab-result" data-passed={gradeTransport(mode,loss,predicted,retries)}>{gradeTransport(mode,loss,predicted,retries)?(ru?'Прогноз верен.':'Prediction correct.'):(ru?'Сравните прогноз с последовательностью событий.':'Compare your prediction with the timeline.')}</p>}</section>
}
