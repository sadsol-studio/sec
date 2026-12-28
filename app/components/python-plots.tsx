import type { Locale } from "../content/course-schema";
import type { PlotData } from "../practice/sandbox.client";

const tick = (x:number) => Number(x.toPrecision(4)).toString();
function range(values:number[], includeZero=false):[number,number]{
  let min=Math.min(...values,...(includeZero?[0]:[])),max=Math.max(...values,...(includeZero?[0]:[]));
  if(min===max){const d=Math.max(0.5,Math.abs(min)*0.05);min-=d;max+=d}
  return [min,max];
}
function Chart({chart,locale}:{chart:PlotData;locale:Locale}){
  const ru=locale==="ru",title=chart.title||(ru?"График результата":"Result plot");
  const [x0,x1]=range(chart.points.map(p=>p[0]));
  const [y0,y1]=range(chart.points.map(p=>p[1]),chart.kind==="bar");
  const left=68,top=18,w=362,h=180;
  const bar=chart.kind==="bar";
  const margin=bar?Math.min(22,w/(chart.points.length+1)/2):0;
  const X=(x:number)=>left+margin+(x-x0)/(x1-x0)*(w-2*margin);
  const Y=(y:number)=>top+h-(y-y0)/(y1-y0)*h;
  const width=Math.max(1,Math.min(28,(w-2*margin)/(chart.points.length+1)*0.85));
  const sorted=chart.points;
  return <figure className="python-plot">
    <figcaption>{title}</figcaption>
    <svg role="img" aria-label={title} viewBox="0 0 450 245" className="python-data-chart">
      {Array.from({length:5},(_,i)=>{
        const x=x0+(x1-x0)*i/4,y=y0+(y1-y0)*i/4;
        return <g key={i}>
          <line x1={left} x2={left+w} y1={Y(y)} y2={Y(y)} stroke="var(--line)"/>
          <text x={left-8} y={Y(y)+3} textAnchor="end" fill="var(--muted)" fontSize="10">{tick(y)}</text>
          <text x={X(x)} y={top+h+15} textAnchor="middle" fill="var(--muted)" fontSize="10">{tick(x)}</text>
        </g>
      })}
      <line x1={left} y1={top} x2={left} y2={top+h} stroke="var(--control)"/>
      <line x1={left} y1={top+h} x2={left+w} y2={top+h} stroke="var(--control)"/>
      {chart.kind==="line" && <polyline points={sorted.map(([x,y])=>X(x)+","+Y(y)).join(" ")} fill="none" stroke="var(--text)" strokeWidth="2.2" strokeLinejoin="round"/>}
      {bar?sorted.map(([x,y],i)=><rect key={i} x={X(x)-width/2} width={width} y={Math.min(Y(0),Y(y))} height={Math.max(0.5,Math.abs(Y(y)-Y(0)))} rx="2" fill="var(--text)"><title>{tick(x)}: {tick(y)}</title></rect>)
        :sorted.map(([x,y],i)=><circle key={i} cx={X(x)} cy={Y(y)} r={chart.kind==="line"?2.8:3.8} fill="var(--text)" stroke="var(--background)"><title>{tick(x)}: {tick(y)}</title></circle>)}
      <text x={left+w/2} y="236" fontSize="10" fill="var(--text)" textAnchor="middle">{chart.xlabel||"x"}</text>
      <text x="14" y={top+h/2} fontSize="10" fill="var(--text)" textAnchor="middle" transform={"rotate(-90,14,"+(top+h/2)+")"}>{chart.ylabel||"y"}</text>
    </svg>
    <details><summary>{ru?"Таблица точек":"Data points"}</summary><div className="python-chart-table"><table><thead><tr><th scope="col">{chart.xlabel||"x"}</th><th scope="col">{chart.ylabel||"y"}</th></tr></thead><tbody>{sorted.map(([x,y],i)=><tr key={i}><td>{x}</td><td>{y}</td></tr>)}</tbody></table></div></details>
  </figure>
}
export function PythonPlots({charts,locale}:{charts:PlotData[];locale:Locale}){
  return charts.length>0?<div className="python-plots">{charts.map((chart,index)=><Chart key={index} chart={chart} locale={locale}/>)}</div>:null;
}
