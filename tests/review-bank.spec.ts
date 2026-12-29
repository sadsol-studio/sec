import {test,expect} from '@playwright/test';
import {reviewQuestionsForCourse,answerMatches,weakReviewTopics,applyReviewOutcome,emptyReviewSchedule,questionForReview} from '../app/personalization/review-schedule';
test('course bank includes distinct micro problems and terms with linked lessons',()=>{
 const questions=reviewQuestionsForCourse('python-foundations');
 expect(questions.filter(q=>q.kind==='problem').length).toBeGreaterThanOrEqual(50);
 expect(questions.filter(q=>q.kind==='term').length).toBeGreaterThan(0);
 expect(new Set(questions.map(q=>q.id)).size).toBe(questions.length);
});
test('short numerical answers accept decimal comma but not wrong numbers',()=>{
 expect(answerMatches(' 0,25 ','0.25')).toBe(true);expect(answerMatches('0.26','0.25')).toBe(false);expect(answerMatches('','0')).toBe(false);
});
test('wrong card identifies lesson and recommends another card in same topic',()=>{
 const q=reviewQuestionsForCourse('python-foundations').find(q=>q.kind==='problem')!;
 const start=Date.UTC(2026,11,29);
 const s=applyReviewOutcome(emptyReviewSchedule,q.id,'incorrect',start);
 expect(weakReviewTopics(s)[0].lessonId).toBe(q.lessonId);
 expect(s.records.some(r=>r.id!==q.id&&questionForReview(r.id)?.lessonId===q.lessonId)).toBe(true);
});
