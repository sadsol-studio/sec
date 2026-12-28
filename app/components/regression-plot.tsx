import { observations, type Locale } from "../content/regression";

const xPosition = (value: number) => `${(value / 11) * 100}%`;
const yPosition = (value: number) => `${(1 - value / 22) * 100}%`;

export function RegressionPlot({ locale }: { locale: Locale }) {
  const ru = locale === "ru";

  return (
    <figure className="regression-figure">
      <figcaption>{ru ? "Линия предсказания" : "A line through the data"}</figcaption>
      <div className="regression-plot" aria-hidden="true">
        <span className="axis-y">y</span>
        <span className="axis-x">x</span>
        {[0, 5, 10, 15, 20].map((value) => <div key={value} className="plot-tick-y" style={{ top: yPosition(value) }}><span>{value}</span></div>)}
        {[2, 4, 6, 8, 10].map((value) => <div key={value} className="plot-tick-x" style={{ left: xPosition(value) }}><span>{value}</span></div>)}
        <div className="plot-line" />
        {observations.map(([feature, target]) => (
          <i key={feature} className="plot-point" style={{ left: xPosition(feature), top: yPosition(target) }} />
        ))}
      </div>
      <p className="sr-only">{ru ? "С ростом признака x целевое значение y в среднем тоже растёт. Прямая приближает наблюдения." : "As the feature x grows, the target y tends to grow. A straight line approximates the observations."}</p>
      <div className="plot-legend" aria-hidden="true"><span><i />{ru ? "Наблюдения" : "Observations"}</span><span><i />{ru ? "Модель" : "Trend line"}</span></div>
    </figure>
  );
}
