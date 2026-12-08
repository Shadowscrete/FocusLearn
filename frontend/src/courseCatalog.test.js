import assert from 'node:assert/strict';
import { test } from 'node:test';

import { catalogCourses, courseForLesson, recordLesson, restoreBreak, restoreCourseProgress,
  resumeLesson } from './courseCatalog.js';

const moduleOne = { id: '21', title: 'Renamed first lesson', starterKey: 'computer-science:0', pages: [] };
const moduleTwo = { id: '22', title: 'Renamed second lesson', starterKey: 'computer-science:1', pages: [] };

test('uses the catalog titles and order with the original starter content', () => {
  const [course] = catalogCourses([{ id: '9', title: 'Renamed course', modules: [moduleTwo, moduleOne] }]);
  assert.equal(course.title, 'Renamed course');
  assert.deepEqual(course.lessons.map(lesson => lesson.title), [moduleTwo.title, moduleOne.title]);
  assert.equal(course.lessons[1].starter.index, 0);
  assert.match(course.lessons[1].starter.content[0], /Computer science studies/);
});

test('restores older progress and breaks after a module has moved', () => {
  const courses = catalogCourses([
    { id: '9', title: 'Original course', modules: [moduleTwo] },
    { id: '10', title: 'Other course', modules: [moduleOne] },
  ]);
  const progress = restoreCourseProgress({
    recent: 'computer-science', courses: { 'computer-science': { index: 0, completed: [0, 1] } },
  }, courses);
  assert.deepEqual(progress.completed, ['21', '22']);
  assert.equal(courseForLesson(courses, progress.recent).id, '10');
  assert.equal(resumeLesson(courses[1], progress).id, '21');
  assert.deepEqual(restoreBreak({ courseId: 'computer-science', index: 0, endAt: 100 }, courses),
    { lessonId: '21', endAt: 100 });
});

test('keeps completion on the same module when a newer catalog changes the order', () => {
  const progress = recordLesson({}, '9', '22', '21');
  const [course] = catalogCourses([{ id: '9', title: 'Course', modules: [moduleTwo, moduleOne] }]);
  assert.equal(resumeLesson(course, progress).id, '22');
  assert.deepEqual(course.lessons.filter(lesson => progress.completed.includes(lesson.id)).map(lesson => lesson.id), ['21']);
});
