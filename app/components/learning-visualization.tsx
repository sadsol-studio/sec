import { useEffect, useState, type ReactNode } from "react";
import "./learning-visualization.css";

export type LearningVisualizationKind = "gradient-descent" | "vector" | "probability" | "confusion" | "attention" | "convolution" | "signal" | "forecast" | "recommendation" | "rl";
type Lang = "ru" | "en";
type Props = { lang: Lang };
type S = [string, string];
const t = (lang: Lang, en: string, ru: string) => lang === "ru" ? ru : en;
const fmt = (n: number, digits = 2) => Number(n.toFixed(digits)).toString();
const percent = (n: number) => `${fmt(n * 100, 1)}%`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const points = (arr: [number, number][]) => arr.map(([x, y]) => `${x},${y}`).join(" ");
const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const divide = (a: number, b: number) => b === 0 ? 0 : a / b;

function Panel({ lang, title, description, children }: Props & { title:S; description:S; children:ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  return <section className="learning-viz">
    <div className="lv-kicker">{t(lang, "INTERACTIVE EXPERIMENT", "ИНТЕРАКТИВНЫЙ ЭКСПЕРИМЕНТ")}</div>
    <h3>{t(lang, ...title)}</h3>
    <p className="lv-description">{t(lang, ...description)}</p>
    <fieldset className="lv-fieldset" disabled={!mounted} aria-label={t(lang, "Experiment controls and results", "Управление экспериментом и результаты")}>
      {children}
    </fieldset>
  </section>;
}
function Slider({ label, value, set, min, max, step = 1 }: { label: string; value: number; set: (n:number)=>void; min:number; max:number; step?:number }) {
  return <label className="lv-control">
    <span>{label}<output>{fmt(value, 3)}</output></span>
    <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={e => set(Number(e.currentTarget.value))}/>
  </label>;
}
function Stat({label, value}: {label:string; value:string|number}) {
  return <div className="lv-stat"><span>{label}</span><strong>{value}</strong></div>;
}
function Results({ children }: {children:ReactNode}) {
  return <div className="lv-results" aria-live="polite">{children}</div>;
}
function Plot({label, children, height = 210}: {label:string; children:ReactNode; height?:number}) {
  return <svg className="lv-plot" viewBox={`0 0 440 ${height}`} role="img" aria-label={label}>{children}</svg>;
}
function Grid({width = 386, height = 154, x = 34, y = 18}: {width?:number; height?:number; x?:number; y?:number}) {
  return <g className="lv-grid">{range(5).map(i=><line key={i} x1={x} y1={y+i*height/4} x2={x+width} y2={y+i*height/4}/>)}
    <line x1={x} y1={y} x2={x} y2={y+height}/></g>;
}
function Legend({entries}: {entries:{label:string; color:string}[]}) {
  return <div className="lv-legend">{entries.map(({label,color})=><span key={label}><i style={{background:color}}/>{label}</span>)}</div>;
}
function BarRows({ rows, max=1, format=fmt }: { rows:{label:string; value:number; detail?:string}[]; max?:number; format?:(n:number)=>string }) {
  return <div className="lv-bars">{rows.map(({label,value,detail})=><div className="lv-bar-row" key={label}>
    <span>{label}</span><div className="lv-bar-track" aria-hidden="true"><div style={{width:`${Math.max(0,Math.min(100,value/max*100))}%`}}/></div><strong>{format(value)}</strong>{detail&&<small>{detail}</small>}
  </div>)}</div>;
}

function GradientDescent({lang}:Props) {
  const [start, setStart] = useState(3);
  const [rate, setRate] = useState(.25);
  const [steps, setSteps] = useState(5);
  const trajectory=[start];
  for(let i=0;i<steps;i++)trajectory.push(trajectory[i]*(1-2*rate));
  const last=trajectory.at(-1)!;
  const span=Math.max(4, ...trajectory.map(Math.abs))*1.12;
  const x=(v:number)=>34+(v+span)*386/(2*span);
  const y=(v:number)=>172-v*154/(span*span);
  const curve=range(101).map(i=>-span+2*span*i/100);
  return <Panel lang={lang} title={["Gradient descent", "Градиентный спуск"]} description={["Minimize f(w)=w². Every step uses w ← w − η·2w. Change the learning rate and see why large steps can diverge.","Минимизируйте f(w)=w². Каждый шаг: w ← w − η·2w. Измените скорость обучения и увидьте, почему большие шаги могут расходиться."]}>
    <div className="lv-controls"><Slider label={t(lang,"Initial weight", "Начальный вес")} value={start} set={setStart} min={-4} max={4} step={.25}/>
      <Slider label={t(lang,"Learning rate η","Скорость обучения η")} value={rate} set={setRate} min={.05} max={1.3} step={.05}/>
      <Slider label={t(lang,"Iterations", "Итерации")} value={steps} set={setSteps} min={0} max={9}/></div>
    <Plot label={t(lang,`Quadratic loss; final weight ${fmt(last)}`,`Квадратичная ошибка; итоговый вес ${fmt(last)}`)}>
      <Grid/><text className="lv-axis-label" x={34} y={12}>f(w)</text><text className="lv-axis-label" x={x(0)} y={193} textAnchor="middle">0</text>
      <text className="lv-axis-label" x={34} y={193}>{fmt(-span)}</text><text className="lv-axis-label" x={420} y={193} textAnchor="end">{fmt(span)}</text>
      <line className="lv-axis" x1={x(0)} x2={x(0)} y1={18} y2={172}/>
      <polyline className="lv-curve" points={points(curve.map(v=>[x(v),y(v*v)]))}/>
      <polyline className="lv-secondary" strokeDasharray="3 3" points={points(trajectory.map(v=>[x(v),y(v*v)]))}/>
      {trajectory.map((v,i)=><circle key={i} cx={x(v)} cy={y(v*v)} r={i===steps?6:3.5} className={i===steps?"lv-last-dot":"lv-dot"}><title>{`${i}: ${fmt(v)}`}</title></circle>)}
    </Plot>
    <Legend entries={[{label:"f(w)=w²",color:"var(--text)"},{label:t(lang,"Steps","Шаги"),color:"var(--lv-accent)"}]}/>
    <Results><Stat label={t(lang,"Final weight","Итоговый вес")} value={fmt(last)}/><Stat label={t(lang,"Loss","Ошибка")} value={fmt(last*last)}/><Stat label={t(lang,"Convergence factor |1−2η|","Множитель сходимости |1−2η|")} value={fmt(Math.abs(1-2*rate))}/></Results>
    <p className="lv-insight">{rate>=1?t(lang,"η ≥ 1: the distance to the minimum does not decrease unless the start is already optimal.","η ≥ 1: расстояние до минимума не уменьшается, если начальная точка не оптимальна."):t(lang,"0 < η < 1: the distance decreases at each step (or is already zero).","0 < η < 1: на каждом шаге расстояние уменьшается (или уже равно нулю).")}</p>
  </Panel>;
}
function VectorExperiment({lang}:Props) {
  const [bx,setBx]=useState(1), [by,setBy]=useState(3);
  const a=[3,1], b=[bx,by], scalar=dot(a,b), len=Math.hypot(...b), lenA=Math.hypot(...a);
  const cosine=len===0?null:scalar/(lenA*len);
  const coeff=scalar/dot(a,a), proj=a.map(v=>v*coeff);
  const extent=5.5, centerX=220, centerY=115, scale=17;
  const px=(v:number)=>centerX+v*scale, py=(v:number)=>centerY-v*scale;
  const draw=(v:number[],color:string,name:string)=><g><line x1={centerX} y1={centerY} x2={px(v[0])} y2={py(v[1])} stroke={color} strokeWidth={3} strokeLinecap="round"/><circle cx={px(v[0])} cy={py(v[1])} r={5} fill={color}/><text x={px(v[0])+7} y={py(v[1])-7} fill={color} fontSize={13}>{name}</text></g>;
  return <Panel lang={lang} title={["Vectors and projection","Векторы и проекция"]} description={["Move the endpoint of b. The sign of a·b reflects the angle; the dashed line is the residual perpendicular to a.","Перемещайте конец b. Знак a·b связан с углом; пунктир — остаток, перпендикулярный a."]}>
    <div className="lv-controls"><Slider label="bₓ" value={bx} set={setBx} min={-4} max={4} step={.25}/><Slider label="bᵧ" value={by} set={setBy} min={-4} max={4} step={.25}/></div>
    <Plot height={230} label={t(lang,`Vectors a=(3,1) and b=(${bx},${by}), projection length ${fmt(scalar/lenA)}`,`Векторы a=(3,1) и b=(${bx},${by}), длина проекции ${fmt(scalar/lenA)}`)}>
      <g className="lv-grid">{range(11).map(i=><g key={i}><line x1={px(i-5)} y1={py(-extent)} x2={px(i-5)} y2={py(extent)}/><line x1={px(-extent)} y1={py(i-5)} x2={px(extent)} y2={py(i-5)}/></g>)}</g>
      <line className="lv-axis" x1={px(-extent)} y1={py(0)} x2={px(extent)} y2={py(0)}/><line className="lv-axis" x1={px(0)} y1={py(-extent)} x2={px(0)} y2={py(extent)}/><text className="lv-axis-label" x={px(extent)+4} y={py(0)-4}>x</text><text className="lv-axis-label" x={px(0)+4} y={py(extent)-4}>y</text>
      <line className="lv-secondary" strokeDasharray="5 4" x1={px(bx)} y1={py(by)} x2={px(proj[0])} y2={py(proj[1])}/>
      {draw(proj,"var(--lv-neutral)","proj")}{draw(a,"var(--text)","a")}{draw(b,"var(--lv-accent)","b")}
    </Plot>
    <Results><Stat label="a · b" value={fmt(scalar)}/><Stat label={t(lang,"Cosine","Косинус")} value={cosine===null?"—":fmt(cosine,3)}/><Stat label={t(lang,"Projection coefficient","Коэффициент проекции")} value={fmt(coeff,3)}/></Results>
    <p className="lv-insight">{cosine===null?t(lang,"A zero vector has no defined angle.","У нулевого вектора угол не определён."):t(lang,`Angle ≈ ${fmt(Math.acos(Math.max(-1,Math.min(1,cosine)))*180/Math.PI,1)}°. Orthogonal residual has dot product zero with a.`,`Угол ≈ ${fmt(Math.acos(Math.max(-1,Math.min(1,cosine)))*180/Math.PI,1)}°. Скалярное произведение остатка и a равно нулю.`)}</p>
  </Panel>;
}
function Probability({lang}:Props) {
  const [n,setN]=useState(8),[p,setP]=useState(.5);
  function choose(n:number,k:number){let out=1;for(let i=1;i<=k;i++)out*= (n-i+1)/i;return out}
  const masses=range(n+1).map(k=>choose(n,k)*p**k*(1-p)**(n-k));
  const max=Math.max(...masses), width=386/(n+1);
  return <Panel lang={lang} title={["Binomial distribution","Биномиальное распределение"]} description={["Independent trials: X counts successes in n Bernoulli trials with success probability p. Change n and p to see the mass move.","Независимые испытания: X считает успехи в n испытаниях Бернулли с вероятностью p. Изменяйте n и p, наблюдая за массой распределения."]}>
    <div className="lv-controls"><Slider label={t(lang,"Trials n","Испытания n")} value={n} set={setN} min={1} max={15}/><Slider label={t(lang,"Success probability p","Вероятность успеха p")} value={p} set={setP} min={0} max={1} step={.05}/></div>
    <Plot label={t(lang,`Binomial masses with mean ${fmt(n*p)}`,`Массы биномиального распределения, среднее ${fmt(n*p)}`)}>
      <Grid/><text className="lv-axis-label" x={34} y={12}>P(X=k)</text><text className="lv-axis-label" x={29} y={20} textAnchor="end">{fmt(max,2)}</text>
      {masses.map((v,k)=><g key={k}><rect x={34+k*width+2} y={172-154*v/max} width={Math.max(1,width-4)} height={154*v/max} className="lv-bar-fill"><title>{`P(X=${k})=${fmt(v,4)}`}</title></rect><text className="lv-axis-label" x={34+(k+.5)*width} y={190} textAnchor="middle">{k}</text></g>)}
    </Plot>
    <Results><Stat label={t(lang,"Mean","Среднее")} value={fmt(n*p)}/><Stat label={t(lang,"Variance","Дисперсия")} value={fmt(n*p*(1-p))}/><Stat label={t(lang,"Total probability","Сумма вероятностей")} value={fmt(masses.reduce((a,b)=>a+b,0))}/></Results>
    <p className="lv-insight">{t(lang,"p=0 and p=1 concentrate all probability at one outcome; p=0.5 makes the distribution symmetric.","При p=0 и p=1 вся вероятность находится в одном исходе; при p=0,5 распределение симметрично.")}</p>
  </Panel>;
}
function Confusion({lang}:Props) {
  const [threshold,setThreshold]=useState(.5);
  const samples=[{p:.95,y:1},{p:.86,y:1},{p:.74,y:0},{p:.69,y:1},{p:.58,y:0},{p:.51,y:1},{p:.45,y:0},{p:.39,y:1},{p:.32,y:0},{p:.16,y:0},{p:.09,y:1},{p:.02,y:0}];
  let tp=0,tn=0,fp=0,fn=0;
  for(const {p,y} of samples){if(y===1){if(p>=threshold)tp++;else fn++;}else{if(p>=threshold)fp++;else tn++;}}
  const precision=divide(tp,tp+fp),recall=divide(tp,tp+fn);
  return <Panel lang={lang} title={["Threshold and confusion matrix","Порог и матрица ошибок"]} description={["A binary prediction is positive at score ≥ threshold. Try moving the threshold: recall and precision need not improve together.","Бинарный прогноз положителен при score ≥ порог. Меняйте порог: полнота и точность не обязательно растут одновременно."]}>
    <Slider label={t(lang,"Threshold","Порог")} value={threshold} set={setThreshold} min={0} max={1} step={.05}/>
    <Plot height={115} label={t(lang,`Classifier scores: threshold ${threshold}, true positives ${tp}, false positives ${fp}`,`Оценки классификатора: порог ${threshold}, истинно положительных ${tp}, ложноположительных ${fp}`)}>
      <line className="lv-axis" x1={34} x2={420} y1={88} y2={88}/><line className="lv-secondary" strokeDasharray="5 3" x1={34+386*threshold} x2={34+386*threshold} y1={8} y2={88}/>
      {samples.map(({p,y},i)=>y===1?<circle key={i} cx={34+386*p} cy={30} r={6} className="lv-dot"><title>{`y=1, p=${p}`}</title></circle>:<rect key={i} x={30+386*p} y={58} width={8} height={8} className="lv-negative"><title>{`y=0, p=${p}`}</title></rect>)}
      <text x={34} y={105} className="lv-axis-label">0</text><text x={420} y={105} textAnchor="end" className="lv-axis-label">1</text>
    </Plot>
    <Legend entries={[{label:t(lang,"Actual positive (circle)","Истинный положительный (круг)"),color:"var(--lv-accent)"},{label:t(lang,"Actual negative (square)","Истинный отрицательный (квадрат)"),color:"var(--lv-neutral)"}]}/>
    <table className="lv-matrix"><caption>{t(lang,"Actual class × predicted class","Истинный класс × прогноз")}</caption><thead><tr><th></th><th scope="col">{t(lang,"Pred. +","Прогноз +")}</th><th scope="col">{t(lang,"Pred. −","Прогноз −")}</th></tr></thead><tbody><tr><th scope="row">{t(lang,"Actual +","Истина +")}</th><td className="lv-correct">TP {tp}</td><td>FN {fn}</td></tr><tr><th scope="row">{t(lang,"Actual −","Истина −")}</th><td>FP {fp}</td><td className="lv-correct">TN {tn}</td></tr></tbody></table>
    <Results><Stat label="Precision" value={tp+fp?percent(precision):"—"}/><Stat label="Recall" value={percent(recall)}/><Stat label="F1" value={percent(divide(2*precision*recall,precision+recall))}/></Results>
    <p className="lv-insight">{t(lang,"Precision is undefined when nothing is predicted positive; F1 uses the zero convention in this experiment.","Precision не определена, когда нет положительных прогнозов; для F1 в этом эксперименте принято нулевое значение.")}</p>
  </Panel>;
}
function Attention({lang}:Props) {
  const [qx,setQx]=useState(1),[qy,setQy]=useState(.5),[temperature,setTemperature]=useState(1);
  const keys=[[1,0],[0,1],[-1,1]], values=[2,6,-1];
  const logits=keys.map(k=>dot(k,[qx,qy])/(Math.sqrt(2)*temperature)), max=Math.max(...logits);
  const exps=logits.map(v=>Math.exp(v-max)),sum=exps.reduce((a,b)=>a+b,0),weights=exps.map(v=>v/sum);
  const output=dot(weights,values);
  return <Panel lang={lang} title={["Scaled dot-product attention","Масштабированное скалярное внимание"]} description={["Three keys compete for a query. Softmax normalizes q·k/√2, rescaled by temperature; the weighted sum of values is the output.","Три ключа конкурируют за запрос. Softmax нормирует q·k/√2, скорректированное температурой; взвешенная сумма значений — выход."]}>
    <div className="lv-controls"><Slider label="q₁" value={qx} set={setQx} min={-3} max={3} step={.25}/><Slider label="q₂" value={qy} set={setQy} min={-3} max={3} step={.25}/><Slider label={t(lang,"Temperature","Температура")} value={temperature} set={setTemperature} min={.25} max={3} step={.25}/></div>
    <BarRows rows={weights.map((value,i)=>({label:`k${i+1}=[${keys[i].join(", ")}]`,value,detail:`v=${values[i]}; logit=${fmt(logits[i])}`}))} format={percent}/>
    <Results><Stat label={t(lang,"Weighted output","Взвешенный выход")} value={fmt(output,3)}/><Stat label={t(lang,"Sum of weights","Сумма весов")} value={fmt(weights.reduce((a,b)=>a+b,0),3)}/></Results>
    <p className="lv-insight">{t(lang,"A smaller temperature makes attention sharper when logits differ. This is an illustrative attention calculation, not a complete Transformer.","Меньшая температура делает внимание резче, если логиты различаются. Это пример вычисления внимания, а не полный Transformer.")}</p>
  </Panel>;
}

function Convolution({lang}:Props) {
  const [kernel,setKernel]=useState("edge"),[sx,setSx]=useState(1),[sy,setSy]=useState(1);
  const image=[[0,0,.1,.15,.1],[0,.1,.8,.8,.15],[.1,.2,1,.85,.1],[0,.1,.9,.75,.1],[0,0,.12,.15,.1]];
  const kernels:Record<string,number[][]>={edge:[[-1,0,1],[-2,0,2],[-1,0,1]],blur:range(3).map(()=>range(3).map(()=>1/9)), identity:[[0,0,0],[0,1,0],[0,0,0]],sharpen:[[0,-1,0],[-1,5,-1],[0,-1,0]]};
  const K=kernels[kernel], calc=(r:number,c:number)=>K.reduce((s,row,i)=>s+row.reduce((a,v,j)=>a+v*image[r+i][c+j],0),0);
  const output=range(3).map(i=>range(3).map(j=>calc(i,j))), value=output[sy][sx];
  const max=Math.max(1,...output.flat().map(Math.abs));
  const cells=(matrix:number[][],scale:number,selected?:(r:number,c:number)=>boolean)=><div className="lv-cells" style={{gridTemplateColumns:`repeat(${matrix[0].length}, minmax(0, 1fr))`}}>{matrix.flatMap((row,r)=>row.map((v,c)=><span key={`${r}-${c}`} className={selected?.(r,c)?"lv-cell-active":""} style={{background:`color-mix(in srgb, ${v<0?"var(--lv-neutral)":"var(--lv-accent)"} ${Math.min(100,Math.abs(v)/scale*35)}%, var(--background))`}}>{fmt(v,2)}</span>))}</div>;
  return <Panel lang={lang} title={["Sliding kernel","Скользящее ядро"]} description={["Apply a 3×3 kernel to a 5×5 image with stride 1 and no padding. This is cross-correlation, the operation used by typical CNN convolutions.","Применяйте ядро 3×3 к изображению 5×5 с шагом 1 без padding. Это кросс-корреляция — операция, обычно используемая CNN-свёртками."]}>
    <div className="lv-controls"><label className="lv-control"><span>{t(lang,"Kernel","Ядро")}</span><select value={kernel} onChange={e=>setKernel(e.currentTarget.value)}>
      <option value="edge">{t(lang,"Sobel x edge","Граница Sobel x")}</option><option value="blur">{t(lang,"Mean blur","Усреднение")}</option><option value="identity">{t(lang,"Identity","Тождественное")}</option><option value="sharpen">{t(lang,"Sharpen","Резкость")}</option></select></label>
      <Slider label={t(lang,"Column","Столбец")} min={0} max={2} value={sx} set={setSx}/><Slider label={t(lang,"Row","Строка")} min={0} max={2} value={sy} set={setSy}/></div>
    <div className="lv-matrix-grid"><div><h4>{t(lang,"Image","Изображение")}</h4>{cells(image,1,(r,c)=>r>=sy&&r<sy+3&&c>=sx&&c<sx+3)}</div><div><h4>{t(lang,"Kernel","Ядро")}</h4>{cells(K,Math.max(1,...K.flat().map(Math.abs)))}</div><div><h4>{t(lang,"Output","Выход")}</h4>{cells(output,max,(r,c)=>r===sy&&c===sx)}</div></div>
    <Results><Stat label={t(lang,"Selected output","Выбранный выход")} value={fmt(value,4)}/><Stat label={t(lang,"Output size","Размер выхода")} value="3 × 3"/></Results>
    <p className="lv-insight">{t(lang,"The outlined input patch and output cell correspond. Multiply nine pairs of pixel and kernel values, then add.","Обведённое входное окно соответствует выходной ячейке. Умножьте девять пар пикселей и элементов ядра и сложите.")}</p>
  </Panel>;
}
function Signal({lang}:Props) {
  const [f,setF]=useState(5),[amplitude,setAmplitude]=useState(.8),[n,setN]=useState(24);
  const samples=range(n).map(i=>Math.sin(2*Math.PI*2*i/n)+amplitude*Math.sin(2*Math.PI*f*i/n));
  const waves=range(161).map(i=>Math.sin(2*Math.PI*2*i/160)+amplitude*Math.sin(2*Math.PI*f*i/160));
  const bins=range(Math.floor(n/2)+1).map(k=>{
    const re=samples.reduce((s,v,i)=>s+v*Math.cos(2*Math.PI*k*i/n),0);
    const im=samples.reduce((s,v,i)=>s-v*Math.sin(2*Math.PI*k*i/n),0);
    const scale=(k===0||2*k===n)?1:2;
    return scale*Math.hypot(re,im)/n;
  });
  const maxWave=2; const y=(v:number)=>95-v*74/maxWave;
  const w=386/(bins.length);const maxBin=Math.max(1.8,...bins);
  const alias=Math.min(f%n,n-f%n);
  return <Panel lang={lang} title={["Sampling and frequency spectrum","Дискретизация и спектр частот"]} description={["Sample a 1-second sum of two sine waves. The lower plot shows the one-sided DFT amplitude. Sampling below twice a frequency can make it appear at another frequency.","Дискретизируйте сумму двух синусоид за 1 секунду. Внизу — односторонняя амплитуда ДПФ. Частота дискретизации ниже удвоенной частоты сигнала может отобразить её на другой частоте."]}>
    <div className="lv-controls"><Slider label={t(lang,"Second frequency (Hz)","Вторая частота (Гц)")} value={f} set={setF} min={1} max={18}/><Slider label={t(lang,"Second amplitude","Вторая амплитуда")} value={amplitude} set={setAmplitude} min={0} max={1} step={.1}/><Slider label={t(lang,"Samples/sec","Отсчётов/сек")} value={n} set={setN} min={8} max={32} step={2}/></div>
    <Plot label={t(lang,"Continuous sine-wave signal and sampled points","Непрерывная синусоида и точки дискретизации")}>
      <Grid/><line className="lv-axis" x1={34} x2={420} y1={95} y2={95}/>
      <polyline className="lv-curve" points={points(waves.map((v,i)=>[34+386*i/160,y(v)]))}/>
      {samples.map((v,i)=><g key={i}><line className="lv-secondary" opacity={.35} x1={34+386*i/n} x2={34+386*i/n} y1={95} y2={y(v)}/><circle className="lv-dot" cx={34+386*i/n} cy={y(v)} r={3}/></g>)}
      <text className="lv-axis-label" x={34} y={190}>0 s</text><text className="lv-axis-label" x={420} y={190} textAnchor="end">1 s</text>
    </Plot>
    <Legend entries={[{label:t(lang,"Signal","Сигнал"),color:"var(--text)"},{label:t(lang,"Samples","Отсчёты"),color:"var(--lv-accent)"}]}/>
    <Plot height={160} label={t(lang,`Spectrum; Nyquist frequency ${n/2} Hz`,`Спектр; частота Найквиста ${n/2} Гц`)}>
      <Grid height={104}/>
      {bins.map((v,i)=><g key={i}><rect className="lv-bar-fill" x={34+w*i+1} y={122-104*v/maxBin} width={Math.max(1,w-2)} height={104*v/maxBin}><title>{`${i} Hz: ${fmt(v,3)}`}</title></rect>{(i%2===0||i===bins.length-1)&&<text className="lv-axis-label" textAnchor="middle" x={34+w*(i+.5)} y={140}>{i}</text>}</g>)}<text className="lv-axis-label" x={34} y={12}>{t(lang,"Amplitude","Амплитуда")}</text><text x={420} y={153} textAnchor="end" className="lv-axis-label">Hz</text>
    </Plot>
    <Results><Stat label={t(lang,"Nyquist limit","Частота Найквиста")} value={`${n/2} Hz`}/><Stat label={t(lang,"Second frequency folds to","Вторая частота сворачивается в")} value={`${alias} Hz`}/></Results>
    <p className="lv-insight">{f>=n/2?t(lang,"At or above Nyquist, this sampled sine can alias or vanish at particular phases. Inspect the spectrum rather than the analog curve alone.","На частоте Найквиста и выше дискретизированная синусоида может отобразиться на другой частоте или исчезнуть при определённой фазе. Смотрите спектр, а не только аналоговый график."):t(lang,"The second frequency lies below Nyquist. Integer-Hz tones align with DFT bins in this one-second window.","Вторая частота ниже Найквиста. Частоты в целых герцах совпадают с бинами ДПФ в этом окне длиной секунду.")}</p>
  </Panel>;
}
function Forecast({lang}:Props) {
  const [window,setWindow]=useState(3),[horizon,setHorizon]=useState(4);
  const series=[4,6,5,9,5,7,6,10,6,8,7,11,7,9,8,12,8,10,9,13], train=series.slice(0,16),test=series.slice(16,16+horizon);
  const data=[...train],pred:number[]=[];
  for(let i=0;i<horizon;i++){const tail=data.slice(-window);const next=tail.reduce((a,b)=>a+b,0)/tail.length;pred.push(next);data.push(next);}
  const naive=range(horizon).map(()=>train.at(-1)!);
  const mae=(p:number[])=>p.reduce((s,v,i)=>s+Math.abs(v-test[i]),0)/test.length;
  const x=(i:number)=>34+386*i/19,y=(v:number)=>172-v*154/14;
  return <Panel lang={lang} title={["Time-series forecast","Прогноз временного ряда"]} description={["Forecast the held-out tail with a recursive trailing mean. No held-out observation is used as a forecasting input. Compare it against the last-value baseline.","Спрогнозируйте отложенный хвост рекурсивным скользящим средним. Ни одно отложенное наблюдение не используется как вход прогноза. Сравните его с прогнозом последнего значения."]}>
    <div className="lv-controls"><Slider label={t(lang,"Mean window","Окно среднего")} value={window} set={setWindow} min={1} max={8}/><Slider label={t(lang,"Horizon","Горизонт")} value={horizon} set={setHorizon} min={1} max={4}/></div>
    <Plot label={t(lang,"Training series, held-out series, recursive forecast and naive baseline","Обучающий ряд, отложенный ряд, рекурсивный прогноз и наивная базовая модель")}>
      <Grid/><rect x={x(15.5)} y={18} width={420-x(15.5)} height={154} fill="var(--selected)" opacity=".6"/><line className="lv-axis" strokeDasharray="4 3" x1={x(15.5)} x2={x(15.5)} y1={18} y2={172}/>
      <polyline className="lv-curve" points={points(train.map((v,i)=>[x(i),y(v)]))}/>
      <polyline className="lv-curve" opacity={.55} strokeDasharray="5 4" points={points([[x(15),y(train.at(-1)!)],...test.map((v,i):[number,number]=>[x(16+i),y(v)])])}/>
      <polyline className="lv-secondary" points={points([[x(15),y(train.at(-1)!)],...pred.map((v,i):[number,number]=>[x(16+i),y(v)])])}/>
      <polyline className="lv-baseline" strokeDasharray="2 3" points={points([[x(15),y(train.at(-1)!)],...naive.map((v,i):[number,number]=>[x(16+i),y(v)])])}/>
      {pred.map((v,i)=><circle className="lv-dot" key={i} cx={x(16+i)} cy={y(v)} r={3.5}/>)}
      <text className="lv-axis-label" x={34} y={190}>1</text><text className="lv-axis-label" x={x(15)} y={190}>16</text><text className="lv-axis-label" x={420} y={190} textAnchor="end">20</text>
    </Plot>
    <Legend entries={[{label:t(lang,"Observed (test dashed)","Наблюдения (тест — пунктир)"),color:"var(--text)"},{label:t(lang,"Mean forecast","Средний прогноз"),color:"var(--lv-accent)"},{label:t(lang,"Naive","Наивный"),color:"var(--lv-neutral)"}]}/>
    <Results><Stat label={t(lang,"Forecast MAE","MAE прогноза")} value={fmt(mae(pred))}/><Stat label={t(lang,"Naive MAE","MAE наивного")} value={fmt(mae(naive))}/></Results>
    <p className="lv-insight">{t(lang,"Window and horizon affect recursive error. This held-out tail is for demonstration; select the window on a separate validation period in a real experiment.","Окно и горизонт влияют на рекурсивную ошибку. Этот хвост служит для демонстрации; в настоящем эксперименте выбирайте окно на отдельном валидационном периоде.")}</p>
  </Panel>;
}
function Recommendation({lang}:Props) {
  const [art,setArt]=useState(.8),[science,setScience]=useState(.2),[mix,setMix]=useState(.25);
  const user=[art,science];
  const catalog=[{name:t(lang,"Art magazine","Журнал об искусстве"),v:[1,.1],pop:.4},{name:t(lang,"Science podcast","Научный подкаст"),v:[.1,1],pop:.6},{name:t(lang,"Design & technology","Дизайн и технологии"),v:[.7,.8],pop:.8},{name:t(lang,"Photography guide","Гид по фотографии"),v:[.9,.3],pop:.5},{name:t(lang,"Popular documentary","Популярный документальный фильм"),v:[.2,.9],pop:.98}];
  const ranked=catalog.map(item=>{
    const similarity=divide(dot(user,item.v),Math.hypot(...user)*Math.hypot(...item.v));
    return {...item,similarity,value:(1-mix)*similarity+mix*item.pop};
  }).sort((a,b)=>b.value-a.value);
  return <Panel lang={lang} title={["Recommendation ranking","Ранжирование рекомендаций"]} description={["Rank fictional items by a blend of cosine similarity to your preference vector and item popularity. Change the balance and inspect the order.","Ранжируйте вымышленные объекты по смеси косинусного сходства с вектором интересов и популярности. Измените баланс и проследите порядок."]}>
    <div className="lv-controls"><Slider label={t(lang,"Interest: art","Интерес: искусство")} value={art} set={setArt} min={0} max={1} step={.1}/><Slider label={t(lang,"Interest: science","Интерес: наука")} value={science} set={setScience} min={0} max={1} step={.1}/><Slider label={t(lang,"Popularity weight","Вес популярности")} value={mix} set={setMix} min={0} max={1} step={.05}/></div>
    <BarRows rows={ranked.map((item,i)=>({label:`${i+1}. ${item.name}`,value:item.value,detail:t(lang,`Similarity ${fmt(item.similarity)} · popularity ${fmt(item.pop)}`,`Сходство ${fmt(item.similarity)} · популярность ${fmt(item.pop)}`)}))} format={fmt}/>
    <Results><Stat label={t(lang,"Top recommendation","Первая рекомендация")} value={ranked[0].name}/><Stat label={t(lang,"Ranking score","Оценка ранга")} value={fmt(ranked[0].value,3)}/></Results>
    <p className="lv-insight">{art===0&&science===0?t(lang,"Zero preference vector: cosine is undefined, so this demonstration uses similarity zero.","Нулевой вектор интересов: косинус не определён, поэтому здесь сходство принято равным нулю."):t(lang,"At weight 1 only popularity matters. At weight 0 ranking depends solely on similarity; neither formula measures actual user satisfaction.","При весе 1 учитывается только популярность. При весе 0 ранжирование зависит лишь от сходства; ни одна формула не измеряет реальную удовлетворённость пользователя.")}</p>
  </Panel>;
}
function Reinforcement({lang}:Props) {
  const [discount,setDiscount]=useState(.9),[iterations,setIterations]=useState(5),[cost,setCost]=useState(-.1);
  // Four nonterminal cells and an absorbing terminal. A left/right move is
  // clipped at the edge; entering terminal yields +1 instead of step cost.
  const terminal=4;
  const q=(s:number,action:-1|1,v:number[])=>{const next=Math.max(0,Math.min(terminal,s+action)); return next===terminal?1:cost+discount*v[next];};
  let values=range(terminal+1).map(()=>0);
  for(let i=0;i<iterations;i++){const old=values;values=old.map((_,s)=>s===terminal?0:Math.max(q(s,-1,old),q(s,1,old)));}
  const actions=values.map((_,s)=>s===terminal?"■":Math.abs(q(s,-1,values)-q(s,1,values))<1e-10?"↔":q(s,1,values)>q(s,-1,values)?"→":"←");
  return <Panel lang={lang} title={["Value iteration on a tiny MDP","Итерация ценности в маленьком MDP"]} description={["A deterministic corridor has four states and a terminal goal with reward +1. Other moves earn the step reward; moving outside the corridor keeps the same state. Every sweep applies the Bellman optimality update to all nonterminal states simultaneously.","В детерминированном коридоре четыре состояния и терминальная цель с наградой +1. Иные движения дают награду за шаг; движение за границу оставляет агента в том же состоянии. Каждая итерация одновременно применяет обновление оптимальности Беллмана ко всем нетерминальным состояниям."]}>
    <div className="lv-controls"><Slider label={t(lang,"Discount γ","Дисконт γ")} value={discount} set={setDiscount} min={0} max={.99} step={.01}/><Slider label={t(lang,"Bellman sweeps","Итерации Беллмана")} value={iterations} set={setIterations} min={0} max={12}/><Slider label={t(lang,"Step reward","Награда за шаг")} value={cost} set={setCost} min={-.5} max={0} step={.05}/></div>
    <div className="lv-mdp" role="list" aria-label={t(lang,"States, values and greedy actions","Состояния, ценности и жадные действия")}>{values.map((value,i)=><div key={i} role="listitem" className={i===terminal?"lv-terminal":""}><span>{i===terminal?t(lang,"Goal","Цель"):`s${i}`}</span><strong>{actions[i]}</strong><span>V={fmt(value,3)}</span></div>)}</div>
    <Results><Stat label={t(lang,"Start-state value","Ценность старта")} value={fmt(values[0],3)}/><Stat label={t(lang,"Goal entry reward","Награда за вход в цель")} value="+1"/><Stat label={t(lang,"Greedy start action","Жадное действие на старте")} value={actions[0]}/></Results>
    <p className="lv-insight">{t(lang,"At the start, all values are zero. A reward reaches distant states one step per synchronous sweep. The terminal value stays zero because entry earns the reward exactly once.","Вначале все ценности нулевые. На каждой синхронной итерации сигнал награды распространяется на один шаг дальше. Ценность терминала остаётся нулевой: награда начисляется ровно один раз при входе.")}</p>
  </Panel>;
}

export function LearningVisualization({kind, lang}: {kind: LearningVisualizationKind; lang:Lang}) {
  switch(kind){
    case "gradient-descent": return <GradientDescent lang={lang}/>;
    case "vector": return <VectorExperiment lang={lang}/>;
    case "probability": return <Probability lang={lang}/>;
    case "confusion": return <Confusion lang={lang}/>;
    case "attention": return <Attention lang={lang}/>;
    case "convolution": return <Convolution lang={lang}/>;
    case "signal": return <Signal lang={lang}/>;
    case "forecast": return <Forecast lang={lang}/>;
    case "recommendation": return <Recommendation lang={lang}/>;
    case "rl": return <Reinforcement lang={lang}/>;
  }
}
