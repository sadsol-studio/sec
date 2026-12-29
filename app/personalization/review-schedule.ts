import {z} from "zod";
import {reviewCardBanks} from "../content/review-cards.generated";
import {catalog} from "../content/catalog";
import {exerciseProgress,type Progress} from "../progress/data";

type Localized = {en:string;ru:string};
export type ReviewQuestion = {
  id:string; lessonId:string; courseId:string; lessonTitle:Localized; courseTitle:Localized;
  kind:"quiz"|"extra"|"practice"|"problem"|"term"; prompt:Localized; promptCode?:string; choices?:Localized[]; answer?:number; shortAnswer?:Localized; explanation:Localized;
};
const l=(en:string,ru:string):Localized=>({en,ru});
const lessonIndex=new Map(catalog.flatMap(course=>course.lessons.map(lesson=>[lesson.id,{lesson,course}] as const)));
const questionMap=new Map<string,ReviewQuestion>();
for(const [id,{lesson,course}] of lessonIndex){
  const base={lessonId:id,courseId:course.id,lessonTitle:lesson.title,courseTitle:course.title};
  const q=lesson.quiz;
  questionMap.set(`quiz:${id}`,{...base,id:`quiz:${id}`,kind:"quiz",prompt:q.question,promptCode:q.promptCode,choices:q.choices,answer:q.answer,explanation:q.explanation});
  questionMap.set(`practice:${id}`,{
    ...base,id:`practice:${id}`,kind:"practice",prompt:lesson.exercise?.description??lesson.summary,explanation:lesson.exercise?.explanation??lesson.quiz.explanation,
  });
}
// Independent, original transfer questions which complement the lesson quiz rather than repeat its wording.
// Only registered for currently available lessons, and never contribute to verified skill mastery.
function extra(id:string,prompt:Localized,choices:Localized[],answer:number,explanation:Localized){
  const entry=lessonIndex.get(id);if(!entry)return;
  questionMap.set(`extra:${id}`,{id:`extra:${id}`,lessonId:id,courseId:entry.course.id,lessonTitle:entry.lesson.title,courseTitle:entry.course.title,kind:"extra",prompt,choices,answer,explanation});
}
extra("python-variables",l("Evaluate in Python: 2 + 3 * 4.","Вычислите в Python: 2 + 3 * 4."),[l("20","20"),l("14","14"),l("24","24")],1,l("Multiplication precedes addition: 2+12=14.","Умножение выполняется раньше сложения: 2+12=14."));
extra("python-loops",l("What does sum(range(1,4)) return?","Что возвращает sum(range(1,4))?"),[l("6","6"),l("10","10"),l("3","3")],0,l("range stops before 4, so 1+2+3=6.","range заканчивается перед 4, поэтому 1+2+3=6."));
extra("linear-algebra-vectors",l("The vectors (2,−1) and (1,2) have which dot product?","Каково скалярное произведение (2,−1) и (1,2)?"),[l("4","4"),l("−2","−2"),l("0","0")],2,l("2·1+(−1)·2=0, hence the vectors are orthogonal.","2·1+(−1)·2=0, следовательно, векторы ортогональны."));
extra("calculus-derivatives",l("For f(x)=x², estimate its slope at x=−3.","Для f(x)=x² найдите наклон в x=−3."),[l("−6","−6"),l("6","6"),l("9","9")],0,l("The derivative is 2x, so at −3 it equals −6.","Производная 2x, поэтому в −3 она равна −6."));
extra("probability-bayes",l("10 of 100 positives are genuine detections. What is P(genuine | positive)?","Из 100 срабатываний 10 истинные. Какова P(истинное | срабатывание)?"),[l("90%","90%"),l("10%","10%"),l("50%","50%")],1,l("Condition on the 100 positive detections: 10/100=.1.","Условие ограничивает выборку 100 срабатываниями: 10/100=0,1."));
extra("statistics-description",l("Sample [1,3,100]: what is its median?","Какова медиана выборки [1,3,100]?"),[l("34.67","34,67"),l("100","100"),l("3","3")],2,l("The median is the middle sorted observation, not the mean.","Медиана — среднее по порядку наблюдение, а не арифметическое среднее."));
extra("optimization-gd",l("With weight w=2, gradient g=4 and learning rate .1, what is the next weight?","При весе w=2, градиенте g=4 и скорости 0,1 каков следующий вес?"),[l("1.6","1,6"),l("2.4","2,4"),l("0.4","0,4")],0,l("Gradient descent subtracts the scaled gradient: 2−.1·4=1.6.","Градиентный спуск вычитает масштабированный градиент: 2−0,1·4=1,6."));
extra("information-theory-surprisal",l("A token is assigned probability 1/16. Its surprisal in bits is…","Токен получил вероятность 1/16. Его неожиданность в битах…"),[l("16","16"),l("−4","−4"),l("4","4")],2,l("−log₂(1/16)=4.","−log₂(1/16)=4."));
extra("ml-foundations-cross-validation",l("When scaling features in a cross-validation fold, where should the scaler be fitted?","На каких данных обучать scaler внутри фолда кросс-валидации?"),[l("Training part of the fold","Обучающая часть фолда"),l("Every row including test data","Все строки, включая тест"),l("Validation part only","Только validation")],0,l("Fit preprocessing on training data only; apply the fitted transform to validation data.","Предобработку обучают лишь на train, затем применяют готовое преобразование к validation."));
extra("ml-foundations-classification",l("A detector raises 20 alarms, 15 are correct. Its precision is…","Детектор выдал 20 сигналов, 15 правильных. Его precision…"),[l("25%","25%"),l("75%","75%"),l("100%","100%")],1,l("Precision = TP/(TP+FP)=15/20=.75.","Precision = TP/(TP+FP)=15/20=0,75."));
extra("ml-feature-engineering-missing",l("Train values are [1,3,5]. A validation value is missing. If imputing by mean, which value is used?","Train=[1,3,5]. В validation значение пропущено. Чем заполнить при иммутации средним?"),[l("5","5"),l("Missing values cannot be filled","Пропуски нельзя заполнить"),l("3","3")],2,l("Training mean = (1+3+5)/3=3, kept fixed on validation.","Среднее train=(1+3+5)/3=3, оно фиксировано для validation."));
extra("vision-detection-segmentation-iou",l("Boxes have intersection area 2 and union area 8. IoU is…","Площадь пересечения рамок 2, объединения 8. IoU…"),[l(".25","0,25"),l(".5","0,5"),l("4","4")],0,l("IoU = intersection/union = 2/8=.25.","IoU = пересечение/объединение = 2/8=0,25."));
extra("nlp-transformers-masking",l("May causal self-attention use token 5 when computing the representation at token 3?","Может ли каузальное self-attention использовать токен 5 при вычислении представления токена 3?"),[l("Yes","Да"),l("No","Нет")],1,l("Causal masking prevents positions from attending to future positions.","Каузальная маска запрещает внимание к будущим позициям."));
extra("time-series-foundations-validation",l("Which split respects future forecasting?","Какое разбиение соблюдает задачу прогноза будущего?"),[l("Use later data for training and earlier for testing","Поздние данные для train, ранние для test"),l("Shuffle all time stamps","Перемешать все даты"),l("Train on earlier data, evaluate on later","Обучить на ранних, оценить на поздних")],2,l("Time order prevents the training data from revealing future observations.","Хронология не позволяет будущим наблюдениям попасть в обучение."));
extra("rl-foundations-returns",l("Immediate reward 1, next reward 2, γ=.5; what is the two-step return?","Немедленная награда 1, следующая 2, γ=0,5; чему равен двухшаговый возврат?"),[l("2","2"),l("3","3"),l("1.5","1,5")],0,l("G=1+.5·2=2.","G=1+0,5·2=2."));

type BankCard={id:string;lessonId:string;kind:"problem"|"term";prompt:Localized;answer:Localized;explanation:Localized;choices?:Localized[]};
const bankByLesson=new Map<string,ReviewQuestion[]>();
const bankByCourse=new Map<string,ReviewQuestion[]>();
for(const bank of reviewCardBanks as unknown as BankCard[][])for(const card of bank){
 const entry=lessonIndex.get(card.lessonId);if(!entry)continue;
 const q:ReviewQuestion={id:card.id,lessonId:card.lessonId,courseId:entry.course.id,courseTitle:entry.course.title,lessonTitle:entry.lesson.title,kind:card.kind,prompt:card.prompt,explanation:card.explanation,shortAnswer:card.answer,choices:card.choices,answer:card.choices?.findIndex(c=>c.ru===card.answer.ru&&c.en===card.answer.en)};
 questionMap.set(q.id,q);
 if(!bankByLesson.has(q.lessonId))bankByLesson.set(q.lessonId,[]);
 bankByLesson.get(q.lessonId)!.push(q);
 if(!bankByCourse.has(q.courseId))bankByCourse.set(q.courseId,[]);
 bankByCourse.get(q.courseId)!.push(q);
}
export function reviewQuestionsForCourse(id:string){return bankByCourse.get(id)??[];}
export function answerMatches(a:string,b:string){
 const normalize=(s:string)=>s.normalize("NFKC").trim().toLocaleLowerCase().replace(/−/g,"-").replace(/\s+/g," ");
 const x=normalize(a),y=normalize(b);if(!x||!y)return false;
 const numeric=/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i;
 if(numeric.test(x)&&numeric.test(y)){const n=Number(x.replace(",",".")),m=Number(y.replace(",","."));return Number.isFinite(n)&&Number.isFinite(m)&&Math.abs(n-m)<=1e-9*Math.max(1,Math.abs(m));}
 return x===y;
}
export function weakReviewTopics(schedule:ReviewSchedule){
 const result=new Map<string,{lessonId:string;courseId:string;title:Localized;errors:number;difficult:number;open:number;nextId:string|null}>();
 for(const r of schedule.records){const q=questionMap.get(r.id);if(!q||!r.incorrect&&!r.difficult)continue;const entry=result.get(q.lessonId)??{lessonId:q.lessonId,courseId:q.courseId,title:q.lessonTitle,errors:0,difficult:0,open:0,nextId:null};entry.errors+=r.incorrect;entry.difficult+=r.difficult;entry.open+=Number(r.lastOutcome==="incorrect"||r.lastOutcome==="difficult");result.set(q.lessonId,entry);}
 const known=new Map(schedule.records.map(r=>[r.id,r]));
 return [...result.values()].map(x=>({...x,nextId:(bankByLesson.get(x.lessonId)??[]).filter(q=>q.kind==="problem").find(q=>!known.get(q.id)?.lastReviewedAt)?.id??(bankByLesson.get(x.lessonId)??[]).find(q=>known.get(q.id)?.lastOutcome==="incorrect")?.id??`quiz:${x.lessonId}`})).sort((a,b)=>b.open-a.open||b.errors+b.difficult-a.errors-a.difficult);
}
const DAY=86_400_000;
export const reviewIntervals=[1,3,7,14] as const;
export const MAX_REVIEW_CARDS=12000;
export const MAX_REVIEW_BYTES=4*1024*1024;
const cap=(n:number)=>Math.min(n,100000);
const timestamp=z.number().int().min(0).max(4102444800000);
const questionId=z.string().max(145).refine(id=>questionMap.has(id),"Unknown review question");
const outcomeSchema=z.enum(["correct","incorrect","recalled","difficult"]);
const originSchema=z.enum(["lesson","assisted","practice","diagnostic","chosen","quiz-outcome"]);
const recordSchema=z.strictObject({
  id:questionId,origin:originSchema,interval:z.union([z.literal(1),z.literal(3),z.literal(7),z.literal(14)]),
  dueAt:timestamp,createdAt:timestamp,lastReviewedAt:timestamp.nullable(),
  correct:z.number().int().min(0).max(100000),incorrect:z.number().int().min(0).max(100000),
  recalled:z.number().int().min(0).max(100000),difficult:z.number().int().min(0).max(100000),
  lastOutcome:outcomeSchema.nullable(),
}).refine(r=>r.dueAt>=r.createdAt && (r.lastReviewedAt===null || r.lastReviewedAt>=r.createdAt),"Invalid review dates");
const scheduleSchema=z.strictObject({
  version:z.literal(1),records:z.array(recordSchema).max(MAX_REVIEW_CARDS).refine(rows=>new Set(rows.map(r=>r.id)).size===rows.length,"Duplicate review cards"),
});
export type ReviewRecord=z.infer<typeof recordSchema>;
export type ReviewSchedule=z.infer<typeof scheduleSchema>;
export type ReviewOutcome=z.infer<typeof outcomeSchema>;
type Origin=z.infer<typeof originSchema>;
export const emptyReviewSchedule:ReviewSchedule={version:1,records:[]};
export function reviewStorageKey(accountId:string|null){return `sadsol.sec.review.v1:${accountId===null?"guest":`account:${encodeURIComponent(accountId)}`}`;}
export function questionForReview(id:string){return questionMap.get(id);}
export function reviewQuestionsForLesson(id:string){return [...["quiz","extra","practice"].map(k=>questionMap.get(`${k}:${id}`)).filter((q):q is ReviewQuestion=>Boolean(q)),...(bankByLesson.get(id)??[])];}
export function parseReviewSchedule(raw:string|null):ReviewSchedule {
  if(raw===null)return emptyReviewSchedule;
  if(raw.length>MAX_REVIEW_BYTES||new TextEncoder().encode(raw).length>MAX_REVIEW_BYTES)throw new Error("Review backup too large");
  return scheduleSchema.parse(JSON.parse(raw));
}
function createCard(id:string,origin:Origin,now:number,dueAt=now):ReviewRecord{
  return {id,origin,interval:1,dueAt,createdAt:Math.min(now,dueAt),lastReviewedAt:null,correct:0,incorrect:0,recalled:0,difficult:0,lastOutcome:null};
}
function appendCard(schedule:ReviewSchedule,card:ReviewRecord,priority=false):ReviewSchedule{
  if(schedule.records.some(r=>r.id===card.id))return schedule;
  if(schedule.records.length<MAX_REVIEW_CARDS)return {...schedule,records:[...schedule.records,card]};
  // A detected mistake or explicit request may replace the farthest scheduled, untouched card.
  if(priority){
    const candidates=schedule.records.filter(r=>r.lastReviewedAt===null&&r.origin!=="chosen").sort((a,b)=>b.dueAt-a.dueAt);
    if(candidates.length)return {...schedule,records:[...schedule.records.filter(r=>r.id!==candidates[0].id),card]};
  }
  return schedule;
}
export function addReviewCard(schedule:ReviewSchedule,id:string,now=Date.now()):ReviewSchedule{
  if(!questionMap.has(id))throw new Error("Unknown review card");
  return appendCard(schedule,createCard(id,"chosen",now),true);
}
export function seedReviewSchedule(schedule:ReviewSchedule,progress:Progress,now=Date.now()):ReviewSchedule {
  let next=schedule;
  const completed=new Set(progress.completed),passed=new Set(progress.passed);
  const lastSuccessful=new Map<string,number>();
  for(const event of progress.history){ const date=Date.parse(event.at); if(Number.isFinite(date)&&date<=now)lastSuccessful.set(event.target,Math.max(lastSuccessful.get(event.target)??0,date));}
  // Prioritize real evidence of assisted learning or diagnostics over routine consolidation.
  const additions:ReviewRecord[]=[];
  const recentCutoff=now-DAY;
  for(const [id,{lesson}] of lessonIndex){
    const primary=lesson.exercise?exerciseProgress(progress,lesson.exercise.id):null;
    const transfer=lesson.transfer?exerciseProgress(progress,lesson.transfer.id):null;
    const independent=Boolean(primary?.independent||transfer?.independent);
    const assistance=!independent&&Boolean(primary?.revealed||primary?.assisted||transfer?.revealed||transfer?.assisted);
    const diagnostic=progress.readiness?.answers[id]===false;
    if(!completed.has(id)&&!passed.has(id)&&!independent&&!assistance&&!diagnostic)continue;
    const known=passed.has(id);
    const at=Math.max(lastSuccessful.get(id)??0,lesson.exercise?lastSuccessful.get(lesson.exercise.id)??0:0,lesson.transfer?lastSuccessful.get(lesson.transfer.id)??0:0);
    const due=known||independent? (at===0?now:at+DAY):now;
    const origin:Origin=diagnostic?"diagnostic":assistance?"assisted":independent?"practice":"lesson";
    additions.push(createCard(`quiz:${id}`,origin,now,diagnostic||assistance?now:due));
    if(questionMap.has(`extra:${id}`)&&(known||independent||assistance))additions.push(createCard(`extra:${id}`,origin,now,assistance?now:due));
    if(assistance&&questionMap.has(`practice:${id}`))additions.push(createCard(`practice:${id}`,"assisted",now));
    for(const card of (bankByLesson.get(id)??[]).filter(q=>q.kind==="problem").slice(0,diagnostic||assistance?3:2))additions.push(createCard(card.id,origin,now,diagnostic||assistance?now:due));
    for(const card of (bankByLesson.get(id)??[]).filter(q=>q.kind==="term").slice(0,1))additions.push(createCard(card.id,origin,now,due));
  }
  const score=(r:ReviewRecord)=>r.origin==="diagnostic"?3:r.origin==="assisted"?2:r.dueAt<=recentCutoff?1:0;
  additions.sort((a,b)=>score(b)-score(a)||a.dueAt-b.dueAt);
  const existing=new Set(next.records.map(r=>r.id));
  for(const card of additions){if(existing.has(card.id))continue;if(next.records.length>=MAX_REVIEW_CARDS)break;next={...next,records:[...next.records,card]};existing.add(card.id);}
  return next;
}
export function applyReviewOutcome(schedule:ReviewSchedule,id:string,outcome:ReviewOutcome,now=Date.now(),source:"review"|"lesson"="review"):ReviewSchedule{
  const question=questionMap.get(id);
  if(!question)throw new Error("Unknown review card");
  if((outcome==="recalled"||outcome==="difficult")&&question.kind!=="practice"&&question.kind!=="term")throw new Error("Self-rating requires a practice card");
  if((outcome==="correct"||outcome==="incorrect")&&(question.kind==="practice"||question.kind==="term")&&source==="review")throw new Error("Practice review is self-rated, not objectively scored");
  const base=appendCard(schedule,createCard(id,source==="lesson"?"quiz-outcome":"chosen",now),true);
  if(!base.records.some(r=>r.id===id))throw new Error("Review schedule is full");
  const updated={...base,records:base.records.map(r=>{
    if(r.id!==id)return r;
    const failed=outcome==="incorrect"||outcome==="difficult";
    const effectiveNow=Math.max(now,r.createdAt,r.lastReviewedAt??0);
    const due=effectiveNow>=r.dueAt;
    const interval=failed?1:source==="lesson"?r.interval:due?reviewIntervals[Math.min(reviewIntervals.indexOf(r.interval)+1,reviewIntervals.length-1)]:r.interval;
    // Re-answering early does not let learners advance an interval; a real mistake resets it.
    const dueAt=failed?effectiveNow+DAY:source==="lesson"?Math.max(r.dueAt,effectiveNow+DAY):due?effectiveNow+interval*DAY:r.dueAt;
    return {...r,interval,dueAt,lastReviewedAt:effectiveNow,lastOutcome:outcome,
      correct:cap(r.correct+Number(outcome==="correct")),incorrect:cap(r.incorrect+Number(outcome==="incorrect")),
      recalled:cap(r.recalled+Number(outcome==="recalled")),difficult:cap(r.difficult+Number(outcome==="difficult"))};
  })};
  if(source==="review"&&(outcome==="incorrect"||outcome==="difficult")){const related=(bankByLesson.get(question.lessonId)??[]).find(q=>q.kind==="problem"&&q.id!==id&&!updated.records.some(r=>r.id===q.id));if(related)return appendCard(updated,createCard(related.id,"diagnostic",now),true);}
  return updated;
}
export function dueReviewCards(schedule:ReviewSchedule,now=Date.now()){
  return schedule.records.filter(r=>r.dueAt<=now).sort((a,b)=>
    Number(b.lastOutcome==="incorrect"||b.lastOutcome==="difficult")-Number(a.lastOutcome==="incorrect"||a.lastOutcome==="difficult") ||
    Number(b.origin==="assisted"||b.origin==="diagnostic")-Number(a.origin==="assisted"||a.origin==="diagnostic") ||
    a.dueAt-b.dueAt||a.id.localeCompare(b.id));
}
export function mergeReviewSchedules(current:ReviewSchedule,incoming:ReviewSchedule):ReviewSchedule {
  const result=new Map(current.records.map(r=>[r.id,r]));
  for(const card of incoming.records){const old=result.get(card.id);
    // The newest reviewed record wins; never inflate counts by summing duplicated backups.
    if(!old||(card.lastReviewedAt!==null&&(old.lastReviewedAt===null||card.lastReviewedAt>old.lastReviewedAt))||(card.lastReviewedAt===null&&old.lastReviewedAt===null&&card.createdAt>old.createdAt))result.set(card.id,card);
  }
  return scheduleSchema.parse({version:1,records:[...result.values()].sort((a,b)=>a.dueAt-b.dueAt).slice(0,MAX_REVIEW_CARDS)});
}
export const REVIEW_UPDATED_EVENT="sadsol-review-updated";
export function readLocalReviewSchedule(accountId:string|null){return parseReviewSchedule(window.localStorage.getItem(reviewStorageKey(accountId)));}
export function writeLocalReviewSchedule(accountId:string|null,schedule:ReviewSchedule){
  const raw=JSON.stringify(scheduleSchema.parse(schedule));
  if(new TextEncoder().encode(raw).length>MAX_REVIEW_BYTES)throw new Error("Review schedule too large");
  window.localStorage.setItem(reviewStorageKey(accountId),raw);
  window.dispatchEvent(new CustomEvent(REVIEW_UPDATED_EVENT,{detail:{key:reviewStorageKey(accountId)}}));
}
// Optional hook for the original lesson quiz. No server mutation and no verified-skill credit.
export function recordLessonQuizOutcome(accountId:string|null,lessonId:string,correct:boolean):boolean{
  try {
    const id=`quiz:${lessonId}`;
    if(!questionMap.has(id))return false;
    const current=readLocalReviewSchedule(accountId);
    const updated=applyReviewOutcome(current,id,correct?"correct":"incorrect",Date.now(),"lesson");
    writeLocalReviewSchedule(accountId,updated);
    return true;
  }catch{return false;}
}

// Completed original Python checks record actual result, regardless of whether the
// original task was assisted; calling code must exclude runtime/network failures.
export function recordLessonPracticeOutcome(accountId:string|null,lessonId:string,correct:boolean):boolean{
  try {
    const id=`practice:${lessonId}`;
    if(!questionMap.has(id))return false;
    const current=readLocalReviewSchedule(accountId);
    const updated=applyReviewOutcome(current,id,correct?"correct":"incorrect",Date.now(),"lesson");
    writeLocalReviewSchedule(accountId,updated);
    return true;
  }catch{return false;}
}
