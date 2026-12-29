import type {AssessmentReporter} from "../content/assessment-reporter";
import {useState} from "react";
import type {Locale} from "../content/course-schema";
import {byteBits,byteValue} from "../practice/byte-model";
import "./byte-model.css";
const targets=[13,32,173,200];
export function ByteModel({locale,onAssess}:{locale:Locale;onAssess?:AssessmentReporter}){
 const ru=locale==="ru";const [bits,setBits]=useState(()=>byteBits(0));const [index,setIndex]=useState(0);
 const [feedback,setFeedback]=useState<"correct"|"wrong"|null>(null);
 const total=byteValue(bits),finished=index>=targets.length;
 return <section className="byte-model">
   <h3>{ru?"Двоичная запись":"Binary representation"}</h3>
   <p>{finished?(ru?"Все четыре числа собраны.":"All four values completed."):(ru?"Соберите число ":"Build the value ")+targets[index]}</p>
   <div className="byte-grid">{bits.map((bit,i)=><button aria-label={(ru?"Разряд ":"Bit ")+(2**(7-i))} aria-pressed={bit===1} key={i} onClick={()=>{setBits(prev=>prev.map((b,j)=>i===j?1-b:b));setFeedback(null)}}><small>{2**(7-i)}</small><strong>{bit}</strong></button>)}</div>
   <div className="byte-output"><code>{bits.join("")}</code><span>= {total}</span></div>
   <div className="byte-actions"><button disabled={finished} onClick={()=>{if(total===targets[index]){onAssess?.("byte-"+(index+1),"pass");setIndex(i=>i+1);setFeedback("correct")}else{onAssess?.("byte-"+(index+1),"fail");setFeedback("wrong")}}}>{ru?"Проверить":"Check"}</button><button onClick={()=>{setIndex(0);setBits(byteBits(0));setFeedback(null)}}>{ru?"Сбросить":"Reset"}</button></div>
   <div role="status">{feedback==="correct"?(ru?"Верно!":"Correct!"):feedback==="wrong"?(ru?"Сложите веса активных разрядов и попробуйте ещё раз.":"Add the enabled bit weights and try again."):""}</div>
 </section>
}
