import { useEffect, useId, useState } from "react";
import type { LessonBlock, Locale } from "../content/course-schema";
type Block = Extract<LessonBlock, { type: "linear-fit" }>;

export function LinearFit({ block, locale }: { block: Block; locale: Locale }) {
  const ru = locale === "ru";
  const weightId = useId();
  const biasId = useId();
  const [interactive, setInteractive] = useState(false);
  useEffect(() => { setInteractive(true); }, []);
  const [weight, setWeight] = useState(block.weight);
  const [bias, setBias] = useState(block.bias);
  const xMin = Math.min(...block.points.map(([x]) => x));
  const xMax = Math.max(...block.points.map(([x]) => x));
  const left = xMin === xMax ? xMin - 1 : xMin;
  const right = xMin === xMax ? xMax + 1 : xMax;
  const predict = (x: number) => weight * x + bias;
  const ys = [...block.points.map(([,y]) => y), predict(left), predict(right)];
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const bottom = yMin - Math.max(1, (yMax - yMin) * .1);
  const top = yMax + Math.max(1, (yMax - yMin) * .1);
  const X = (x: number) => 38 + (x - left) / (right - left) * 320;
  const Y = (y: number) => 188 - (y - bottom) / (top - bottom) * 158;
  const mse = block.points.reduce((sum, [x, y]) => sum + (y - predict(x)) ** 2, 0) / block.points.length;
  return <section id={block.id} className="reader-section interactive-linear-fit">
    <h2>{block.title[locale]}</h2>
    <p>{ru ? "Меняйте вес и смещение. Линия, остатки и средняя квадратичная ошибка пересчитываются по учебным данным." : "Change the weight and bias. The fitted line, residuals and mean squared error recalculate on the learning data."}</p>
    <div className="fit-controls">
      <label htmlFor={weightId}>{ru ? "Вес (w)" : "Weight (w)"} <strong>{weight.toFixed(1)}</strong></label>
      <input id={weightId} type="range" disabled={!interactive} min={-5} max={5} step={0.1} value={weight} onChange={event => setWeight(Number(event.target.value))} />
      <label htmlFor={biasId}>{ru ? "Смещение (b)" : "Bias (b)"} <strong>{bias.toFixed(1)}</strong></label>
      <input id={biasId} type="range" disabled={!interactive} min={-10} max={10} step={0.1} value={bias} onChange={event => setBias(Number(event.target.value))} />
    </div>
    <svg viewBox="0 0 390 210" role="img" aria-label={ru ? "Наблюдения и линия регрессии" : "Observations and regression line"}>
      {[0, .25, .5, .75, 1].map((f) => { const y = bottom + (top-bottom)*f; return <g key={f}><line x1="38" y1={Y(y)} x2="358" y2={Y(y)} stroke="var(--line)"/><text x="32" y={Y(y)} textAnchor="end" dominantBaseline="middle" fontSize="8" fill="var(--muted)">{y.toFixed(1)}</text></g>; })}
      <line x1="38" y1="188" x2="358" y2="188" stroke="var(--control)"/>
      <line x1="38" y1="30" x2="38" y2="188" stroke="var(--control)"/>
      {block.points.map(([x,y],i) => <line key={i} x1={X(x)} x2={X(x)} y1={Y(y)} y2={Y(predict(x))} stroke="var(--control)" strokeDasharray="2 2"/>)}
      <line x1={X(left)} y1={Y(predict(left))} x2={X(right)} y2={Y(predict(right))} stroke="var(--text)" strokeWidth="2" />
      {block.points.map(([x,y],i) => <circle key={i} cx={X(x)} cy={Y(y)} r="3.3" fill="var(--text)" stroke="var(--background)"/>)}
      <text x="38" y="202" textAnchor="middle" fill="var(--muted)" fontSize="9">{left}</text>
      <text x="358" y="202" textAnchor="middle" fill="var(--muted)" fontSize="9">{right}</text>
    </svg>
    <div className="fit-result"><p aria-live="polite">MSE: <strong data-testid="linear-mse">{mse.toFixed(3)}</strong></p><button type="button" disabled={!interactive} className="button secondary" onClick={() => {setWeight(block.weight);setBias(block.bias);}}>{ru ? "Сбросить параметры" : "Reset parameters"}</button></div>
    <details><summary>{ru ? "Данные и прогнозы" : "Data and predictions"}</summary><table><thead><tr><th scope="col">x</th><th scope="col">y</th><th scope="col">ŷ</th></tr></thead><tbody>{block.points.map(([x,y],i) => <tr key={i}><td>{x}</td><td>{y}</td><td>{predict(x).toFixed(2)}</td></tr>)}</tbody></table></details>
  </section>;
}
