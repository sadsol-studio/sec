import { expect, test } from "@playwright/test";
import { catalog, catalogLessonPath, projectPath } from "../app/content/catalog";
import { hasTerminalPractice } from "../app/practice/terminal-model";
import { directions, directionIdForCourse } from "../app/content/directions";

test("all planned directions publish real courses, projects and verified exercise definitions", () => {
  for (const direction of directions) {
    const courses=catalog.filter(course=>directionIdForCourse(course.direction)===direction.id);
    expect(courses.length,direction.id).toBeGreaterThan(0);
    for(const course of courses){
      expect(course.project,`${course.id} final project`).toBeDefined();
      expect(course.lessons.some(lesson=>Boolean(lesson.exercise)),course.id).toBe(true);
      expect(course.sources.length,course.id).toBeGreaterThan(0);
    }
  }
});

const executable = catalog.flatMap(course=>[
  ...course.lessons.filter(lesson=>!hasTerminalPractice(lesson.id)&&!lesson.sqlPractice?.length).flatMap(lesson=>[{exercise:lesson.exercise,alternate:false},{exercise:lesson.transfer,alternate:true}].flatMap(({exercise,alternate})=>exercise?[{id:exercise.id,path:catalogLessonPath(course.id,lesson.id),direction:course.direction,exercise,alternate}]:[])),
  ...(course.project?.exercise?[{id:course.project.exercise.id,path:projectPath(course.id,course.project.id),direction:course.direction,exercise:course.project.exercise,alternate:false}]:[])
]);
const representative = directions.flatMap(direction=>executable.find(item=>item.direction === direction.id)??[]);
const selected= process.env.SADSOL_VERIFY_ALL_CONTENT==="1"?executable:representative;
for(const item of selected){
  test(`browser Python reference: ${item.id}`,async({page})=>{
    test.setTimeout(45000);
    await page.goto("/en"+item.path);
    if(item.alternate) await page.getByText("Try an independent alternate task",{exact:true}).click();
    const workspace=item.alternate?page.locator(".transfer-task"):page.locator("main");
    await workspace.getByRole("textbox",{name:item.alternate?"Alternate Python editor":"Python editor",exact:true}).fill(item.exercise.solution,{timeout:12000});
    await workspace.getByRole("button",{name:"Run checks"}).click();
    await expect(workspace.getByText(`${item.exercise.checks.length} of ${item.exercise.checks.length} checks passed.`,{exact:true})).toBeVisible({timeout:28000});
  });
}
