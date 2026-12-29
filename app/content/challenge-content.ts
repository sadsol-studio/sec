import rawChallenges from "./challenge-data";
import type { Locale } from "./course-schema";

type Text = Record<Locale, string>;
export type Metric = "accuracy" | "mae" | "f1";
export type Challenge = {
  id: string; title: Text; summary: Text; features: string[]; target: Text; metric: Metric; level: number;
  train: (number | null)[][]; test: (number | null)[][];
  source: {label:string; url:string|null; license:string; synthetic:boolean};
  advice: Text; errors: Text; split:"stratified"|"chronological"|"random"; classes:number[]|null;
  goal:number; baseline:number; baselinePrediction:number;
};
// All observations are bundled; no training-time dataset request.
export const challenges: readonly Challenge[] = rawChallenges as Challenge[];
export const CHALLENGE_RESULT_PREFIX = "SADSOL_CHALLENGE_RESULT ";
export type ChallengeScore = {
  score:number; baseline:number; goal:number; n:number; passed:boolean; beatsBaseline:boolean;
  errors:{index:number;actual:number;predicted:number}[]; confusion:number[][]|null;
};
export function challengeStarter(challenge:Challenge,locale:Locale):string {
  const ru=locale==="ru";
  const body=challenge.metric==="mae"
    ? "    from statistics import median\n    prediction = median(train_y)"
    : challenge.metric==="f1" ? "    prediction = 1"
    : "    from collections import Counter\n    counts = Counter(train_y)\n    prediction = min(counts, key=lambda c: (-counts[c], c))";
  return [
    "# " +(ru?"НАЧАЛЬНЫЙ BASELINE — замените своим обучением и прогнозом.":"STARTER BASELINE — replace with your own fitting and prediction."),
    "# "+(ru?"Доступны train_x, train_y, test_x; test_y не передаётся в функцию.":"Inputs: train_x, train_y, test_x; test_y is not passed to your function."),
    "# "+(ru?"Возвратите список чисел длиной len(test_x) в исходном порядке.":"Return a numeric list of len(test_x), in the original order."),
    "def make_predictions(train_x, train_y, test_x):",body,"    return [prediction for _ in test_x]",""
  ].join("\n");
}
function literal(value:unknown):string {
  // Decode JSON in Python to preserve null -> None.
  return "__challenge_json.loads("+JSON.stringify(JSON.stringify(value))+")";
}
export function buildChallengeCode(challenge:Challenge,learnerCode:string):string {
  const init=[
    "import json as __challenge_json",
    "train_x = "+literal(challenge.train.map(row=>row.slice(0,-1))),
    "train_y = "+literal(challenge.train.map(row=>row[row.length-1])),
    "test_x = "+literal(challenge.test.map(row=>row.slice(0,-1))),
    "features = "+literal(challenge.features)
  ].join("\n");
  // Labels are bundled for a transparent evaluator, not a secure exam.
  // Run make_predictions BEFORE the evaluator exposes the test labels.
  const before=[
    "import json as __challenge_json",
    "import math as __challenge_math",
    "__challenge_preds = list(make_predictions(train_x, train_y, test_x))",
    "__challenge_y = "+literal(challenge.test.map(row=>row[row.length-1])),
    "__challenge_classes = "+literal(challenge.classes),
    "__challenge_metric = "+literal(challenge.metric),
    "__challenge_goal = "+challenge.goal,
    "__challenge_base = "+challenge.baseline,
  ].join("\n");
  const evaluation=String.raw`
if len(__challenge_preds) != len(__challenge_y):
    raise ValueError("Return exactly one prediction per test row.")
if any(type(p) not in (float, int) or not __challenge_math.isfinite(p) or abs(p) > 1e12 for p in __challenge_preds):
    raise ValueError("Predictions must be finite numeric values.")
if __challenge_classes is not None and any(p not in __challenge_classes for p in __challenge_preds):
    raise ValueError("Use the stated class labels only.")
if __challenge_metric == "mae":
    __challenge_score = sum(abs(a-b) for a,b in zip(__challenge_y,__challenge_preds))/len(__challenge_y)
    __challenge_beats = __challenge_score < __challenge_base
    __challenge_pass = __challenge_score <= __challenge_goal
    __challenge_confusion = None
else:
    __challenge_confusion = [[sum(a==c and b==r for a,b in zip(__challenge_y,__challenge_preds)) for r in __challenge_classes] for c in __challenge_classes]
    if __challenge_metric == "f1":
        tp = __challenge_confusion[1][1]
        fp = __challenge_confusion[0][1]
        fn = __challenge_confusion[1][0]
        __challenge_score = 2*tp/(2*tp+fp+fn) if 2*tp+fp+fn else 0
    else:
        __challenge_score = sum(a==b for a,b in zip(__challenge_y,__challenge_preds))/len(__challenge_y)
    __challenge_beats = __challenge_score > __challenge_base
    __challenge_pass = __challenge_score >= __challenge_goal
__challenge_pairs = [(i,a,b) for i,(a,b) in enumerate(zip(__challenge_y,__challenge_preds)) if a!=b]
__challenge_pairs.sort(key=lambda r: -abs(r[1]-r[2]) if __challenge_metric=="mae" else r[0])
__challenge_result = {"score": __challenge_score, "baseline": __challenge_base, "goal": __challenge_goal, "n":len(__challenge_y), "passed":__challenge_pass, "beatsBaseline":__challenge_beats, "errors":[{"index":i,"actual":a,"predicted":b} for i,a,b in __challenge_pairs[:6]], "confusion":__challenge_confusion}
`;
  return init + "\n\n" + learnerCode + "\n\n" + before + "\n" + evaluation + "\nprint(" + JSON.stringify(CHALLENGE_RESULT_PREFIX) + " + __challenge_json.dumps(__challenge_result,allow_nan=False))\n";
}
// Validate text returned by the fixed local evaluator.
export function parseChallengeResult(output:string):ChallengeScore|null {
  const line=output.split("\n").filter(s=>s.startsWith(CHALLENGE_RESULT_PREFIX)).at(-1);
  if(!line)return null;
  try {
    const x:unknown=JSON.parse(line.slice(CHALLENGE_RESULT_PREFIX.length));
    if(!x||typeof x!=="object")return null;
    const r=x as ChallengeScore;
    const numeric=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
    if(![r.score,r.baseline,r.goal,r.n].every(numeric)||
      !Number.isInteger(r.n)||r.n<1||r.n>1000||typeof r.passed!=="boolean"||
      typeof r.beatsBaseline!=="boolean"||!Array.isArray(r.errors)||r.errors.length>6||
      !r.errors.every(e=>e&&Number.isInteger(e.index)&&e.index>=0&&e.index<r.n&&numeric(e.actual)&&numeric(e.predicted)))return null;
    if(r.confusion!==null&&(!Array.isArray(r.confusion)||r.confusion.length>10||
      !r.confusion.every(row=>Array.isArray(row)&&row.length===r.confusion!.length&&row.every(v=>Number.isInteger(v)&&v>=0))))return null;
    return r;
  }catch{return null;}
}
export function metricName(metric:Metric):string {return {mae:"MAE",f1:"F1",accuracy:"Accuracy"}[metric];}
