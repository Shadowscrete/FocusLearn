import React, { useEffect, useRef, useState } from 'react';

import LessonSpeech, { splitSentences } from './LessonSpeech.jsx';

export const courses = [
  {
    id: 'computer-science',
    title: 'Introduction to Computer Science',
    description: 'See how computers use information and follow instructions.',
    chapter: 1,
    lessons: [
      ['Computing in everyday life', 'Computer science studies how computers use information to solve problems. A map app, for example, compares routes and suggests a way to get somewhere.', 'Name one app you use. What information do you give it, and what does it give you back?', 'In the map app, input is the information it receives, such as your starting location and destination. The app processes that information by comparing possible routes. The route it displays is the output. If traffic changes, the app can use that new information to suggest a different route.'],
      ['What is an algorithm?', 'An algorithm is a set of steps for solving a problem. To find the largest number in a list, compare each number with the largest one you have seen so far.', 'Try it with 4, 9, and 2. Which number do you keep after each comparison?', 'Start with the first number as your largest so far. For 4, 9, and 2, start with 4, replace it with 9, then keep 9 when you compare it with 2. Starting with 0 would give the wrong result for an all-negative list, because 0 is larger than every number in that list and is not one of its entries.'],
      ['From steps to a program', 'A program expresses instructions in a language a computer can run. A program could read a list of numbers, find the largest one, and display the result.', 'What should the program tell someone who gives it an empty list?', 'A program can handle special inputs by checking them before it runs the usual steps. For an empty list, it can display a message saying there is no number to compare. For a list with one number, that number is already the largest.'],
      ['Hardware and software', 'Hardware is the physical equipment in a computer system. Software is the programs and instructions that run on that equipment.', 'On a phone, which is hardware: the touchscreen or the calculator app?', 'When you tap a calculator app, the touchscreen detects the tap. The software decides which calculation to perform. The screen then displays the result. The touchscreen and screen are hardware. The calculator app is software.'],
      ['Find and fix an error', 'A bug is an error that makes a program behave differently from what you expect. Debugging means finding the cause of the bug and checking that your fix works.', 'A calculator should show 7 for 3 + 4, but it shows 1. Which operation might the program be using?', 'Write down the input, the expected result, and the actual result. If 3 + 4 shows 1, check whether the program subtracts the smaller number from the larger one. After a fix, run the same test again. Then try another addition, such as 2 + 5.'],
    ],
  },
  {
    id: 'problem-solving',
    title: 'Break Down a Problem',
    description: 'Turn a big task into smaller steps you can test.',
    chapter: 2,
    lessons: [
      ['Start with the goal', 'Before choosing steps, describe what a successful result looks like. For a study timer, the goal might be to remind you when ten minutes are up.', 'How would you tell whether your study timer worked?', 'A useful goal describes something you can observe. For a ten-minute timer, you can start it, wait ten minutes, and check whether a reminder appears. A goal such as “make studying easier” is harder to test because it does not say what the timer should do.'],
      ['Split the task', 'A smaller task is often easier to work on. A study timer needs to accept a duration, count down, and display a message when the time is up.', 'Which part of the timer could you try first?', 'You can test the duration input, countdown, and reminder separately. If the timer counts down to zero but stays silent, start by checking what happens when it reaches zero. That narrows the problem to the step that should show the reminder.'],
      ['Reuse a solution', 'A countdown also works for a break timer. You can keep the countdown steps and change the length of time or the message at the end.', 'What would you change to use the same timer for a five-minute break?', 'Keep the countdown as a reusable part. Give it a duration and a message when you start it. A study timer could use ten minutes and say “Study time is up,” while a break timer could use five minutes and say “Break is over.”'],
      ['Spot a pattern', 'A pattern is something that repeats or follows a rule. Spotting a pattern can help you use one set of steps for several similar tasks.', 'What pattern do you notice in reminders at 10, 20, and 30 minutes?', 'Suppose a tutoring app follows a schedule that sends a reminder every ten minutes. Instead of entering each time by hand, use the rule “add ten minutes” to find the next reminder. That gives 10, 20, 30, then 40 minutes.'],
      ['Choose what matters', 'Abstraction means keeping the details needed for a task. You can leave out details that do not affect the result.', 'Which detail matters to a countdown: its duration or the name of the student’s favorite song?', 'A countdown needs a duration and a way to tell when time is up. It does not need the student’s favorite song to work. If the app later plays that song at the end, the song matters to the alarm feature, but it still does not change how the timer counts.'],
    ],
  },
  {
    id: 'data-structures',
    title: 'Organize Data',
    description: 'Explore lists, queues, and ways to look things up.',
    chapter: 3,
    lessons: [
      ['Make a list', 'A list keeps items in order. A playlist uses that order to decide which song comes next.', 'In the list apple, mango, banana, which item comes after mango?', 'An item’s position tells you where it sits in a list. Moving the first song to the end of a playlist changes when it plays, even though the playlist still contains the same songs. A list can also keep repeated items, such as a song you want to hear twice.'],
      ['Take turns with a queue', 'A queue handles items in the order they arrive. If three people join a line, the person who arrived first goes first.', 'Mia joins a queue, then Sam, then Jo. Who goes after Mia?', 'Items join the back of a queue and leave from the front. This is called first in, first out. If Mia and Sam are waiting and Mia leaves, Sam is now at the front. A new arrival joins behind Sam.'],
      ['Look up a value', 'A key helps you find a matching value. In a contact list, a name can be the key and a phone number can be the value.', 'If a bus timetable uses a route number as a key, what could it return?', 'For a lookup that returns one exact contact, the key should identify that contact uniquely. A name may be shared by two people. A unique contact ID lets you look up the right entry even if the names match.'],
      ['Use a stack', 'A stack lets you add and remove items from one end, called the top. The newest item comes off first. This is called last in, first out.', 'You stack a red book, then a blue book, then a green book. Which book is easiest to remove first?', 'An undo button can use a stack. If you type a word, change its color, and make it bold, the bold change is on top. Pressing Undo reverses that change first. Pressing Undo again reverses the color change.'],
      ['Find a unique item', 'A set is a collection that keeps each item only once. It is useful when you care whether an item is present and want to avoid duplicates.', 'You add red, blue, red, and green to a set. How many different colors are there?', 'A class poll records red, blue, red, and green. A list can preserve every vote, including both votes for red. A set shows which colors were picked at least once: red, blue, and green. Use the list to count votes and the set to count different choices.'],
    ],
  },
];

export function courseProgressKey(accountId) {
  return `focuslearn.courses.${accountId}`;
}

export function viewedLessons(record) {
  if (!record) return [];
  return record.viewed ?? [...new Set([...(record.completed ?? []), record.index ?? 0])];
}

export function recentStarterCourse(progress) {
  const course = courses.find(item => item.id === progress.recent);
  if (!course) return null;
  return {
    id: course.id,
    title: course.title,
    completedPages: progress.courses?.[course.id]?.completed?.length ?? 0,
    totalPages: course.lessons.length,
  };
}

export default function StarterCourse({
  progress, onProgressChange, initialCourseId = null, focusMode, onTakeBreak, onLessonComplete,
  completion, onOpenReview,
}) {
  const [selected, setSelected] = useState(initialCourseId);
  const [readingRate, setReadingRate] = useState('1');
  const [activeSentence, setActiveSentence] = useState(null);
  const heading = useRef(null);
  const course = courses.find(item => item.id === selected);
  const record = progress.courses?.[selected];
  const index = record?.index ?? 0;
  const [title, explanation, practice, example] = course?.lessons[index] ?? [];
  const completed = record?.completed ?? [];
  const feedback = completion?.courseId === selected && completion.index === index ? completion : null;
  const lessonKey = `${selected}-${index}`;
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

  useEffect(() => { heading.current?.focus(); }, [selected, index]);

  function saveCourse(id, nextIndex, finished) {
    const viewed = [...new Set([...viewedLessons(progress.courses?.[id]), nextIndex])];
    onProgressChange({
      recent: id,
      courses: { ...progress.courses, [id]: { index: nextIndex, completed: finished, viewed } },
    });
  }

  if (!course) {
    const CatalogTitle = focusMode ? 'h1' : 'h2';
    return (
      <section className="course-catalog" aria-labelledby="course-catalog-title">
        <CatalogTitle id="course-catalog-title" ref={heading} tabIndex={-1}>Choose a course</CatalogTitle>
        <div className="course-catalog-grid">
          {courses.map(item => {
            const saved = progress.courses?.[item.id];
            const count = saved?.completed?.length ?? 0;
            const total = item.lessons.length;
            return (
              <article className="student-card course-catalog-card" key={item.id}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <label htmlFor={`progress-${item.id}`}>{count} of {total} lessons complete</label>
                <progress id={`progress-${item.id}`} aria-label={`${item.title}: ${count} of ${total} lessons complete`}
                  value={count} max={total} />
                {saved && <span className="course-viewed-count">{viewedLessons(saved).length} of {total} lessons viewed</span>}
                <button className="button" type="button" onClick={() => {
                  saveCourse(item.id, saved?.index ?? 0, saved?.completed ?? []);
                  setSelected(item.id);
                }}>
                  {count === total ? 'Review course' : saved ? 'Continue course' : 'Start course'}
                  <span className="visually-hidden">: {item.title}</span>
                </button>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  const CourseTitle = focusMode ? 'h1' : 'h2';
  const LessonTitle = focusMode ? 'h2' : 'h3';
  return (
    <section className="student-card course-reader" aria-labelledby="starter-course-title">
      <div className="course-reader-tools">
        {!focusMode && <button className="button outline" type="button" onClick={() => setSelected(null)}>All courses</button>}
        <LessonSpeech key={lessonKey} rate={readingRate} onRateChange={setReadingRate}
          onSentenceChange={onSentenceChange}
          paragraphs={[title, explanation, 'Worked example.', example, 'Try it.', practice]} />
      </div>
      <CourseTitle id="starter-course-title">{course.title}</CourseTitle>
      <p>Lesson {index + 1} of {course.lessons.length} · {completed.length} complete</p>
      <LessonTitle ref={heading} tabIndex={-1}>{title}</LessonTitle>
      <p className="lesson-completion" role="status">{feedback?.message}</p>
      {feedback?.courseComplete && (
        <section className="student-card course-completion" aria-labelledby="course-completion-title">
          <h3 id="course-completion-title">Course complete!</h3>
          <div className="review-controls">
            <button className="button" type="button" onClick={() => onOpenReview('quiz', selected)}>Try the quiz</button>
            <button className="button outline" type="button" onClick={() => onOpenReview('flashcards', selected)}>
              Review flashcards
            </button>
          </div>
        </section>
      )}
      <p>{renderSentences(explanation, 1)}</p>
      <section className="lesson-example" aria-labelledby="lesson-example">
        <h4 id="lesson-example">Worked example</h4>
        <p>{renderSentences(example, 3)}</p>
      </section>
      <p><strong>Try it</strong> {renderSentences(practice, 5)}</p>
      <nav aria-label="Lesson navigation" className="course-reader-navigation">
        <button className="button outline" type="button" disabled={index === 0}
          onClick={() => saveCourse(selected, index - 1, completed)}>Previous lesson</button>
        <button className="button" type="button" disabled={completed.length === course.lessons.length && index === course.lessons.length - 1}
          onClick={() => {
            const nextCompleted = [...new Set([...completed, index])];
            const nextIndex = Math.min(index + 1, course.lessons.length - 1);
            saveCourse(selected, nextIndex, nextCompleted);
            if (!completed.includes(index)) {
              onLessonComplete(selected, nextCompleted.length === course.lessons.length, nextIndex);
            }
          }}>
          {index < course.lessons.length - 1
            ? (completed.includes(index) ? 'Next lesson' : 'Complete and continue')
            : (completed.includes(index) ? 'Course complete' : 'Complete lesson')}
        </button>
      </nav>
      <button className="button outline course-break" type="button" onClick={() => onTakeBreak(selected)}>Save and take a break</button>
      <p className="course-source">
        Based on <a href={`https://openstax.org/books/introduction-computer-science/pages/${course.chapter}-introduction`}>
          Introduction to Computer Science, Chapter {course.chapter}
        </a> by Jean-Claude Franchitti, OpenStax. FocusLearn rewrote the explanations and examples.
        {' '}<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.
      </p>
    </section>
  );
}
