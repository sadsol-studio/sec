import { catalog } from "../content/catalog";
import { directionIdForCourse, directions, type DirectionId } from "../content/directions";
import type { CareerGoal, Progress, ReadinessAssessment } from "../progress/data";
import type { Locale } from "../content/course-schema";
type GoalId = Exclude<CareerGoal["id"],"custom">;
const base: DirectionId[] = ["programming","mathematics","machine-learning"];
const sharedDeep: DirectionId[] = [...base,"deep-learning"];
export const careerGoals: Record<GoalId,{title:string; description:{ru:string;en:string}; directions:DirectionId[]}> = {
  "ml-engineer": {title:"ML Engineer",description:{ru:"Прогнозирование, модели и полный цикл ML",en:"Prediction, models and the ML lifecycle"},directions:[...sharedDeep,"ml-systems"]},
  "data-scientist": {title:"Data Scientist",description:{ru:"Анализ данных, статистика и эксперименты",en:"Data analysis, statistics and experiments"},directions:[...base,"time-series"]},
  "cv-engineer": {title:"Computer Vision Engineer",description:{ru:"Изображения, видео и распознавание",en:"Images, video and recognition"},directions:[...sharedDeep,"computer-vision","ml-systems"]},
  "nlp-engineer": {title:"NLP Engineer",description:{ru:"Текст, токенизация и языковые модели",en:"Text, tokenization and language models"},directions:[...sharedDeep,"nlp-llm"]},
  "llm-engineer": {title:"LLM Engineer",description:{ru:"Трансформеры, языковые модели и RAG",en:"Transformers, language models and RAG"},directions:[...sharedDeep,"nlp-llm","ml-systems","ml-research"]},
  "deep-learning-engineer": {title:"Deep Learning Engineer",description:{ru:"Нейронные сети, PyTorch и архитектуры",en:"Neural networks, PyTorch and architectures"},directions:[...sharedDeep,"ml-systems"]},
  "rl-engineer": {title:"Reinforcement Learning Engineer",description:{ru:"Агенты, среды и обучение с подкреплением",en:"Agents, environments and reinforcement learning"},directions:[...sharedDeep,"reinforcement-learning"]},
  "audio-engineer": {title:"Audio & Speech ML Engineer",description:{ru:"Звук, распознавание и синтез речи",en:"Audio, speech recognition and synthesis"},directions:[...sharedDeep,"audio-speech"]},
  "forecasting-engineer": {title:"Forecasting Engineer",description:{ru:"Временные ряды и прогнозирование",en:"Time series and forecasting"},directions:[...sharedDeep,"time-series"]},
  "recsys-engineer": {title:"Recommender Systems Engineer",description:{ru:"Ранжирование, рекомендации и поиск",en:"Ranking, recommendations and retrieval"},directions:[...sharedDeep,"recommendation"]},
  "mlops-engineer": {title:"MLOps Engineer",description:{ru:"Деплой, мониторинг и инфраструктура",en:"Deployment, monitoring and infrastructure"},directions:[...base,"ml-systems"]},
  "mlsecops-engineer": {title:"MLSecOps Engineer",description:{ru:"Надёжность, безопасность и ответственная эксплуатация моделей",en:"Reliability, security and responsible ML operations"},directions:[...base,"ml-systems"]},
  "ai-researcher": {title:"AI Researcher",description:{ru:"Воспроизведение исследований и эксперименты",en:"Research reproduction and experiments"},directions:[...sharedDeep,"ml-research"]},
  "python-developer": {title:"Python Developer",description:{ru:"Язык Python, инструменты, алгоритмы и данные",en:"Python, tools, algorithms and data"},directions:["programming"]},
  "ml-mathematics": {title:"ML Mathematics",description:{ru:"Математический фундамент машинного обучения",en:"Mathematical foundations for ML"},directions:["programming","mathematics"]},
};
export function goalTitle(goal:CareerGoal){return goal.id==="custom"?goal.title:careerGoals[goal.id].title;}
export function routeDirections(goal:CareerGoal){return goal.id==="custom"?base:careerGoals[goal.id].directions;}
export function routeCourses(goal:CareerGoal){
  const route = routeDirections(goal);
  const selected = new Set(catalog.filter(course=>{
    if(!route.includes(directionIdForCourse(course.direction)!))return false;
    if(goal.id==="nlp-engineer"&&course.id.startsWith("llm-"))return false;
    if(course.id==="mlsecops-foundations"&&goal.id!=="mlsecops-engineer")return false;
    return true;
  }).map(course=>course.id));
  // Include explicit dependencies even if a prerequisite is outside the chosen directions.
  for(const course of [...catalog].reverse())if(selected.has(course.id))for(const prerequisite of course.requires)selected.add(prerequisite);
  return catalog.filter(course=>selected.has(course.id));
}
export function effectiveDirections(goal:CareerGoal):DirectionId[]{
  return [...new Set(routeCourses(goal).map(course=>directionIdForCourse(course.direction)).filter((id):id is DirectionId=>id!==undefined))];
}
export function assessmentCandidates(goal:CareerGoal){
  const courses=routeCourses(goal);
  return effectiveDirections(goal).flatMap(id=>{
    const available=courses.filter(course=>directionIdForCourse(course.direction)===id);
    const choices=[{course:available[0],position:0,level:"foundation" as const},{course:available[Math.floor((available.length-1)/2)],position:.5,level:"application" as const},{course:available[available.length-1],position:1,level:"advanced" as const}];
    const seen=new Set<string>();
    return choices.flatMap(({course,position,level})=>{
      if(!course)return [];
      const lesson=course.lessons[Math.floor((course.lessons.length-1)*position)];
      if(!lesson||seen.has(lesson.id))return [];
      seen.add(lesson.id);
      return [{course,lesson,direction:id,level}];
    });
  });
}
export function assessmentFor(goal:CareerGoal, answers:Record<string,number>):ReadinessAssessment{
  return {goal:goal.id,answers:Object.fromEntries(assessmentCandidates(goal).filter(({lesson})=>Object.hasOwn(answers,lesson.id)).map(({lesson})=>[lesson.id,answers[lesson.id]===lesson.quiz.answer])),completedAt:new Date().toISOString()};
}
export function learningRoute(goal:CareerGoal, readiness:ReadinessAssessment|null, progress:Progress){
  const courses=routeCourses(goal), candidates=assessmentCandidates(goal);
  const valid=readiness?.goal===goal.id?readiness:null;
  const groups=effectiveDirections(goal).map(id=>{
    const questions=candidates.filter(q=>q.direction===id);
    const answered=questions.filter(q=>valid&&Object.hasOwn(valid.answers,q.lesson.id));
    const correct=answered.filter(q=>valid?.answers[q.lesson.id]).length;
    return {id, title:directions.find(d=>d.id===id)!.title, total:questions.length, correct, answered:answered.length, quick:questions.length>0&&answered.length===questions.length&&correct===questions.length};
  });
  const remaining=courses.flatMap(course=>course.lessons.filter(lesson=>!progress.completed.includes(lesson.id)||!progress.passed.includes(lesson.id)).map(lesson=>({course,lesson})));
  const gaps=groups.filter(group=>!group.quick);
  let weak:typeof remaining[number]|undefined;
  for(const group of gaps){
    const questions=candidates.filter(q=>q.direction===group.id);
    const gap=questions.find(q=>!valid||valid.answers[q.lesson.id]!==true);
    const groupRemaining=remaining.filter(({course})=>directionIdForCourse(course.direction)===group.id);
    if(!groupRemaining.length)continue;
    const targetIndex=gap?courses.findIndex(course=>course.id===gap.course.id):-1;
    const later=groupRemaining.find(item=>courses.findIndex(course=>course.id===item.course.id)>=targetIndex);
    weak=later??groupRemaining[0];
    break;
  }
  // Assessment informs a starting point but keeps the prerequisite-ordered route visible.
  // A fully answered diagnostic should not send an advanced learner back to variables.
  // Recommend a capstone-level lesson in the chosen specialization without marking prerequisites complete.
  const focus:Partial<Record<CareerGoal["id"],DirectionId>>={
    "cv-engineer":"computer-vision","nlp-engineer":"nlp-llm","llm-engineer":"nlp-llm",
    "rl-engineer":"reinforcement-learning","audio-engineer":"audio-speech","forecasting-engineer":"time-series",
    "recsys-engineer":"recommendation","data-scientist":"machine-learning","deep-learning-engineer":"deep-learning",
    "ml-engineer":"ml-systems","mlops-engineer":"ml-systems","mlsecops-engineer":"ml-systems",
    "ai-researcher":"ml-research","python-developer":"programming","ml-mathematics":"mathematics",
  };
  const advanced=valid&&groups.every(group=>group.quick)
    ? [...candidates].reverse().find(q=>q.direction===(focus[goal.id]??"machine-learning")&&q.level==="advanced")
    : undefined;
  const applied=advanced?remaining.find(item=>item.lesson.id===advanced.lesson.id)??remaining.find(item=>item.course.id===advanced.course.id):undefined;
  const next=weak??applied??remaining[0]??null;
  return {courses,groups,next,correct:groups.reduce((s,g)=>s+g.correct,0),total:groups.reduce((s,g)=>s+g.total,0)};
}
export function goalLabel(goal:CareerGoal,locale:Locale){return goal.id==="custom"?goal.title:careerGoals[goal.id].description[locale];}
