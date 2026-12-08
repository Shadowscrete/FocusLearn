import { starterLessons } from './starterLessons.js';

export function catalogCourses(catalog) {
  return catalog.map(({ modules, ...course }) => ({
    ...course,
    lessons: modules.map(module => {
      const [courseId, index] = (module.starterKey ?? '').split(':');
      const source = starterLessons[courseId];
      const content = source?.lessons?.[index];
      return {
        ...module,
        starter: content ? { courseId, index: Number(index), chapter: source.chapter, content } : null,
      };
    }),
  }));
}

export function courseProgressKey(accountId) {
  return `focuslearn.courses.${accountId}`;
}

export function courseForLesson(courses, lessonId) {
  return courses.find(course => course.lessons.some(lesson => lesson.id === lessonId));
}

export function resumeLesson(course, progress) {
  return course.lessons.find(lesson => lesson.id === progress.positions?.[course.id])
    ?? course.lessons.find(lesson => !progress.completed?.includes(lesson.id))
    ?? course.lessons[0];
}

export function recordLesson(progress, courseId, lessonId, completedId) {
  return {
    version: 2,
    recent: lessonId,
    positions: { ...progress.positions, [courseId]: lessonId },
    viewed: [...new Set([...(progress.viewed ?? []), lessonId])],
    completed: completedId === undefined ? (progress.completed ?? [])
      : [...new Set([...(progress.completed ?? []), completedId])],
  };
}

export function restoreCourseProgress(saved, courses) {
  if (saved?.version === 2) return saved;
  const progress = { version: 2, recent: null, positions: {}, viewed: [], completed: [] };
  const byStarterKey = new Map(courses.flatMap(course => course.lessons
    .filter(lesson => lesson.starterKey).map(lesson => [lesson.starterKey, { course, lesson }])));

  for (const [courseKey, record] of Object.entries(saved?.courses ?? {})) {
    if (!record) continue;
    const completed = record.completed ?? [];
    const viewed = record.viewed ?? [...new Set([...completed, record.index ?? 0])];
    for (const index of completed) {
      const entry = byStarterKey.get(`${courseKey}:${index}`);
      if (entry) progress.completed.push(entry.lesson.id);
    }
    for (const index of viewed) {
      const entry = byStarterKey.get(`${courseKey}:${index}`);
      if (entry) progress.viewed.push(entry.lesson.id);
    }
    const current = byStarterKey.get(`${courseKey}:${record.index ?? 0}`);
    if (!current) continue;
    progress.positions[current.course.id] = current.lesson.id;
    if (saved.recent === courseKey) progress.recent = current.lesson.id;
  }
  return progress;
}

export function restoreBreak(saved, courses) {
  if (!Number.isFinite(saved?.endAt)) return null;
  const lessonId = saved.lessonId ?? courses.flatMap(course => course.lessons)
    .find(lesson => lesson.starterKey === `${saved.courseId}:${saved.index}`)?.id;
  return courseForLesson(courses, lessonId) ? { lessonId, endAt: saved.endAt } : null;
}
