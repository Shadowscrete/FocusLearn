import React, { useEffect, useRef, useState } from 'react';

import { recordLesson, resumeLesson } from './courseCatalog.js';
import LessonSpeech, { splitSentences } from './LessonSpeech.jsx';

export default function StarterCourse({
  courses, progress, onProgressChange, initialCourseId = null, focusMode, onTakeBreak, onLessonComplete,
  completion, onOpenReview,
}) {
  const [selected, setSelected] = useState(initialCourseId);
  const [readingRate, setReadingRate] = useState('1');
  const [activeSentence, setActiveSentence] = useState(null);
  const heading = useRef(null);
  const course = courses.find(item => item.id === selected && item.lessons.length > 0);
  const lesson = course && resumeLesson(course, progress);
  const index = course?.lessons.indexOf(lesson);
  const completed = progress.completed ?? [];
  const viewed = progress.viewed ?? [];
  const completedCount = course?.lessons.filter(item => completed.includes(item.id)).length ?? 0;
  const isComplete = completed.includes(lesson?.id);
  const feedback = completion?.courseId === selected && completion.lessonId === lesson?.id ? completion : null;
  const lessonKey = lesson?.id;
  const onSentenceChange = React.useCallback((paragraphIndex, sentenceIndex) => {
    setActiveSentence(sentenceIndex === null ? null : { lessonKey, paragraphIndex, sentenceIndex });
  }, [lessonKey]);

  function renderSentences(paragraph, paragraphIndex) {
    return splitSentences(paragraph).map((sentence, sentenceIndex) => (
      <span key={sentenceIndex} className={activeSentence?.lessonKey === lessonKey &&
        activeSentence.paragraphIndex === paragraphIndex && activeSentence.sentenceIndex === sentenceIndex
        ? 'lesson-sentence-active' : undefined}>{sentence}</span>
    ));
  }

  useEffect(() => { heading.current?.focus(); }, [selected, lessonKey]);

  if (!course) {
    const CatalogTitle = focusMode ? 'h1' : 'h2';
    return (
      <section className="course-catalog" aria-labelledby="course-catalog-title">
        <CatalogTitle id="course-catalog-title" ref={heading} tabIndex={-1}>Choose a course</CatalogTitle>
        {courses.length === 0 && <p>No courses yet.</p>}
        <div className="course-catalog-grid">
          {courses.map(item => {
            const total = item.lessons.length;
            const count = item.lessons.filter(lesson => completed.includes(lesson.id)).length;
            const viewedCount = item.lessons.filter(lesson => viewed.includes(lesson.id)).length;
            return (
              <article className="student-card course-catalog-card" key={item.id}>
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
                {total === 0 ? <p>No modules yet.</p> : <>
                  <label htmlFor={`progress-${item.id}`}>{count} of {total} lessons complete</label>
                  <progress id={`progress-${item.id}`} aria-label={`${item.title}: ${count} of ${total} lessons complete`}
                    value={count} max={total} />
                  {viewedCount > 0 && <span className="course-viewed-count">{viewedCount} of {total} lessons viewed</span>}
                  <button className="button" type="button" onClick={() => {
                    onProgressChange(recordLesson(progress, item.id, resumeLesson(item, progress).id));
                    setSelected(item.id);
                  }}>
                    {count === total ? 'Review course' : viewedCount > 0 ? 'Continue course' : 'Start course'}
                    <span className="visually-hidden">: {item.title}</span>
                  </button>
                </>}
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  const CourseTitle = focusMode ? 'h1' : 'h2';
  const LessonTitle = focusMode ? 'h2' : 'h3';
  const [explanation, practice, example] = lesson.starter?.content ?? [];
  const starterParagraphs = lesson.starter ? [explanation, 'Worked example.', example, 'Try it.', practice] : [];
  const paragraphs = [lesson.title, ...starterParagraphs, ...lesson.pages.flatMap(page => [page.heading, page.bodyText])];
  const canReview = course.lessons.some(item => item.starter && completed.includes(item.id));

  function openLesson(next, completedId) {
    onProgressChange(recordLesson(progress, course.id, next.id, completedId));
  }

  return (
    <section className="student-card course-reader" aria-labelledby="starter-course-title">
      <div className="course-reader-tools">
        {!focusMode && <button className="button outline" type="button" onClick={() => setSelected(null)}>All courses</button>}
        <LessonSpeech key={lessonKey} rate={readingRate} onRateChange={setReadingRate}
          onSentenceChange={onSentenceChange} paragraphs={paragraphs} />
      </div>
      <CourseTitle id="starter-course-title">{course.title}</CourseTitle>
      {!focusMode && course.lessons.length > 1 && (
        <details className="course-outline">
          <summary>Modules</summary>
          <ol>{course.lessons.map(item => (
            <li key={item.id}>
              <button className="course-outline-link" type="button" aria-current={item.id === lesson.id ? 'step' : undefined}
                onClick={() => openLesson(item)}>{item.title}</button>
            </li>
          ))}</ol>
        </details>
      )}
      <p>Lesson {index + 1} of {course.lessons.length} · {completedCount} complete</p>
      <LessonTitle ref={heading} tabIndex={-1}>{lesson.title}</LessonTitle>
      <p className="lesson-completion" role="status">{feedback?.message}</p>
      {feedback?.courseComplete && (
        <section className="student-card course-completion" aria-labelledby="course-completion-title">
          <h3 id="course-completion-title">Course complete!</h3>
          {canReview && <div className="review-controls">
            <button className="button" type="button" onClick={() => onOpenReview('quiz', selected)}>Try the quiz</button>
            <button className="button outline" type="button" onClick={() => onOpenReview('flashcards', selected)}>
              Review flashcards
            </button>
          </div>}
        </section>
      )}
      {lesson.starter && <>
        <p>{renderSentences(explanation, 1)}</p>
        <section className="lesson-example" aria-labelledby="lesson-example">
          <h4 id="lesson-example">Worked example</h4>
          <p>{renderSentences(example, 3)}</p>
        </section>
        <p><strong>Try it</strong> {renderSentences(practice, 5)}</p>
      </>}
      {lesson.pages.map((page, pageIndex) => {
        const headingIndex = 1 + starterParagraphs.length + pageIndex * 2;
        return <section className="course-page" key={page.id}>
          <h4>{renderSentences(page.heading, headingIndex)}</h4>
          <p>{renderSentences(page.bodyText, headingIndex + 1)}</p>
          {page.imageUrl && <img src={page.imageUrl} alt="" loading="lazy" />}
        </section>;
      })}
      {!lesson.starter && lesson.pages.length === 0 && <p>No content has been added to this module yet.</p>}
      <nav aria-label="Lesson navigation" className="course-reader-navigation">
        <button className="button outline" type="button" disabled={index === 0}
          onClick={() => openLesson(course.lessons[index - 1])}>Previous lesson</button>
        <button className="button" type="button" disabled={isComplete && index === course.lessons.length - 1}
          onClick={() => {
            const next = course.lessons[index + 1] ?? lesson;
            openLesson(next, lesson.id);
            if (!isComplete) onLessonComplete(selected, completedCount + 1 === course.lessons.length, next.id);
          }}>
          {index < course.lessons.length - 1
            ? (isComplete ? 'Next lesson' : 'Complete and continue')
            : (isComplete ? 'Lesson complete' : 'Complete lesson')}
        </button>
      </nav>
      <button className="button outline course-break" type="button" onClick={() => onTakeBreak(lesson.id)}>Save and take a break</button>
      {lesson.starter && <p className="course-source">
        Based on <a href={`https://openstax.org/books/introduction-computer-science/pages/${lesson.starter.chapter}-introduction`}>
          Introduction to Computer Science, Chapter {lesson.starter.chapter}
        </a> by Jean-Claude Franchitti, OpenStax. FocusLearn rewrote the explanations and examples.
        {' '}<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.
      </p>}
    </section>
  );
}
