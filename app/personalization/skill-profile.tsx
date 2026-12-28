import { Link } from "react-router";
import { catalog, catalogLessonPath, courseForLesson } from "../content/catalog";
import { directions } from "../content/directions";
import { evaluateSkills, type SkillStatus } from "../content/skills";
import type { Locale } from "../content/course-schema";
import type { LearningState } from "../learning-state";

const labels: Record<SkillStatus, { en: string; ru: string }> = {
  unassessed: { en: "Not assessed", ru: "Не проверено" },
  knowledge: { en: "Knowledge check passed", ru: "Теория зачтена" },
  assisted: { en: "Solved with guidance", ru: "Решено с разбором" },
  practice: { en: "Independent practice passed", ru: "Самостоятельная практика зачтена" },
  verified: { en: "Verified", ru: "Подтверждено" },
};

function radarPoint(index: number, fraction: number) {
  const angle = -Math.PI / 2 + (index / directions.length) * Math.PI * 2;
  return [200 + Math.cos(angle) * 120 * fraction, 165 + Math.sin(angle) * 120 * fraction];
}
const polygon = (fractions: number[]) => fractions.map((fraction, index) => radarPoint(index, fraction).join(",")).join(" ");

export function SkillProfile({ locale, state }: { locale: Locale; state: LearningState }) {
  const ru = locale === "ru";
  const evaluated = evaluateSkills(state.progress);
  const count = evaluated.filter((skill) => skill.status === "verified").length;
  const axes = directions.map((direction) => {
    const available = evaluated.filter((skill) => skill.direction === direction.id);
    return { ...direction, skills: available, verified: available.filter((skill) => skill.status === "verified").length };
  });
  const fractions = axes.map((axis) => axis.skills.length ? axis.verified / axis.skills.length : 0);
  return <section className="plain-panel skill-profile">
    <h2>{ru ? "Карта компетенций" : "Skill map"}</h2>
    <p className="skill-count">{ru ? `Проверено навыков: ${count} из ${evaluated.length}` : `Verified skills: ${count} of ${evaluated.length}`}</p>
    <p>{ru ? "Это подтверждённые навыки опубликованных курсов, а не оценка ваших способностей. Для зачёта нужны верный тест и самостоятельное решение задачи. Просмотр лекций навыки не повышает." : "This describes verified skills in published courses, not your overall ability. Mastery needs a correct quiz and an independent coding result; watching a video does not count."}</p>
    <div className="skill-chart">
      <svg viewBox="0 0 400 330" role="img" aria-label={ru ? "Радар компетенций" : "Skill radar"}>
        {[0.25, 0.5, 0.75, 1].map((fraction) => <polygon key={fraction} points={polygon(axes.map(() => fraction))} fill="none" stroke="var(--line)" strokeWidth="1"/>)}
        {axes.map((axis, index) => {
          const [x,y] = radarPoint(index, 1);
          const [lx,ly] = radarPoint(index, 1.21);
          return <g key={axis.id}><line x1="200" y1="165" x2={x} y2={y} stroke="var(--line)" />
            <text x={lx} y={ly} dominantBaseline="middle" textAnchor="middle" fontSize="9.5" fill="var(--muted)">{axis.short[locale]}</text></g>;
        })}
        <polygon points={polygon(fractions)} fill="var(--text)" opacity=".14" stroke="var(--text)" strokeWidth="2"/>
        {axes.map((axis,index) => axis.skills.length > 0 && <circle key={axis.id} cx={radarPoint(index,fractions[index])[0]} cy={radarPoint(index,fractions[index])[1]} r="3" fill="var(--text)"/>)}
      </svg>
    </div>
    <div className="skill-breakdown">{axes.map((axis) => <details key={axis.id} className="skill-axis"><summary><strong>{axis.title[locale]}</strong><span>{axis.skills.length ? `${axis.verified}/${axis.skills.length}` : (ru ? "Нет опубликованных проверок" : "No published assessments")}</span></summary>
      {axis.skills.length > 0 ? <ul>{axis.skills.map((skill) => <li key={skill.id}>
        <Link to={`/${locale}${catalogLessonPath(courseForLesson(skill.lessonId)!.id, skill.lessonId)}`}>{skill.title[locale]}</Link>
        <small>{labels[skill.status][locale]}</small>
      </li>)}</ul> : <p>{ru ? "Направление запланировано; оценка появится после публикации проверяемых задач." : "This direction is planned; assessment will be available when graded exercises are published."}</p>}
    </details>)}</div>
    <p className="skill-foot">{ru ? "Результаты предназначены для самопроверки, не для сертификации." : "Results are for self-assessment, not certification."} · {ru ? "Курсов доступно" : "Available courses"}: {catalog.length}</p>
  </section>;
}
