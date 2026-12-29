import type {Course} from './course-schema';
import {hasTerminalPractice} from '../practice/terminal-model';
import {lectureWorkshops} from './lecture-workshops';
import {appliedPracticeIndex} from './applied-practice.generated';
export function lessonTaskCount(lesson:Course['lessons'][number]){
 const written=lesson.blocks.filter(b=>b.type==='theory'&&['independent','independent-work','independent-practice'].includes(b.id)).length;
 const executable=lesson.sqlPractice?.length??(hasTerminalPractice(lesson.id)?1:Number(Boolean(lesson.exercise))+Number(Boolean(lesson.transfer)));
 return Number(Boolean(lesson.casePractice))+Number(Boolean(lesson.interactive))+written+executable+(lectureWorkshops[lesson.id]?.length??0)+(appliedPracticeIndex[lesson.id]?.count??0);
}
