import React, { useRef, useState } from 'react';
import { reviewQuestions } from './reviewQuestions.js';

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function Flashcards({ entries }) {
  const [round, setRound] = useState(entries);
  const [queue, setQueue] = useState(entries);
  const [missed, setMissed] = useState([]);
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const cardButton = useRef(null);
  const summary = useRef(null);

  function move(nextIndex) {
    setIndex(nextIndex);
    setShowAnswer(false);
  }

  function startRound(cards) {
    const shuffled = shuffle(cards);
    setRound(shuffled);
    setQueue(shuffled);
    setMissed([]);
    move(0);
  }

  function rateCard(known) {
    const current = queue[index];
    const next = queue.filter(card => card !== current);
    if (!known) {
      next.push(current);
      if (!missed.includes(current)) setMissed([...missed, current]);
    }
    setQueue(next);
    move(next.length ? index % next.length : 0);
    if (next.length) cardButton.current.focus();
  }

  React.useEffect(() => {
    if (!queue.length) summary.current?.focus();
  }, [queue.length]);

  if (!queue.length) {
    return (
      <div className="review-content">
        <h3 ref={summary} tabIndex={-1}>Round complete</h3>
        <p role="status">{round.length} of {round.length} cards known.</p>
        <nav aria-label="Flashcard review options">
          {missed.length > 0 && <button type="button" className="button" onClick={() => startRound(missed)}>
            Review the cards I missed
          </button>}
          <button type="button" className="button outline" onClick={() => startRound(entries)}>Start over (shuffled)</button>
        </nav>
      </div>
    );
  }

  const { card: [question, answer], lessonTitle } = queue[index];
  return (
    <div className="review-content">
      <p>Card {index + 1} of {queue.length} · {lessonTitle}</p>
      <p role="status">{round.length - queue.length} of {round.length} cards known</p>
      <button className="flashcard" ref={cardButton} type="button" data-flipped={showAnswer}
        aria-label={showAnswer ? 'Show question' : 'Reveal answer'}
        aria-describedby="flashcard-visible-text"
        onClick={() => setShowAnswer(current => !current)}>
        <span className="flashcard-inner">
          <span className="flashcard-face flashcard-front" aria-hidden={showAnswer}>
            <span className="flashcard-label">Question</span>
            <span className="flashcard-text" id={showAnswer ? undefined : 'flashcard-visible-text'}>{question}</span>
            <span className="flashcard-hint">Flip to reveal the answer</span>
          </span>
          <span className="flashcard-face flashcard-back" aria-hidden={!showAnswer}>
            <span className="flashcard-label">Answer</span>
            <span className="flashcard-text" id={showAnswer ? 'flashcard-visible-text' : undefined}>{answer}</span>
            <span className="flashcard-hint">Flip back to the question</span>
          </span>
        </span>
      </button>
      <span className="visually-hidden" role="status">{showAnswer ? answer : question}</span>
      {showAnswer && (
        <div className="review-controls">
          <button className="button" type="button" onClick={() => rateCard(true)}>Got it</button>
          <button className="button outline" type="button" onClick={() => rateCard(false)}>Still learning</button>
        </div>
      )}
      <nav aria-label="Flashcard navigation">
        <button type="button" className="button outline" disabled={index === 0}
          onClick={() => move(index - 1)}>Previous card</button>
        <button type="button" className="button outline" disabled={index === queue.length - 1}
          onClick={() => move(index + 1)}>Next card</button>
      </nav>
    </div>
  );
}

function Quiz({ entries, onOpenLesson }) {
  const [difficulty, setDifficulty] = useState('Easy');
  const [attempt, setAttempt] = useState(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState('');
  const questionHeading = useRef(null);
  const answerDestination = useRef(null);
  const question = attempt?.questions[index];

  function startQuiz(event) {
    event.preventDefault();
    const questions = shuffle(entries.map(entry => {
      const [prompt, correct, ...incorrect] = entry[difficulty];
      return { prompt, correct, choices: shuffle([correct, ...incorrect]), lessonTitle: entry.lessonTitle,
        lessonId: entry.lessonId };
    }));
    resetQuiz(difficulty, questions);
  }

  function resetQuiz(level, questions) {
    setAttempt({ difficulty: level, questions });
    setIndex(0);
    setAnswers([]);
    setSelected('');
  }

  function submitAnswer(event) {
    event.preventDefault();
    if (!selected || answers[index] !== undefined) return;
    setAnswers([...answers, selected]);
  }

  const checked = answers[index] !== undefined;
  const score = attempt?.questions.filter((item, position) => item.correct === answers[position]).length ?? 0;
  const finished = checked && answers.length === attempt?.questions.length;
  const missed = finished ? attempt.questions.filter((item, position) => item.correct !== answers[position]) : [];
  const missedLessons = [...new Map(missed.map(item => [item.lessonId, item])).values()];

  React.useEffect(() => {
    if (checked) answerDestination.current?.focus();
    else questionHeading.current?.focus();
  }, [question, checked]);

  return (
    <>
      <form className="review-controls" onSubmit={startQuiz}>
        <label htmlFor="quiz-difficulty">Difficulty</label>
        <select id="quiz-difficulty" value={difficulty} onChange={event => setDifficulty(event.target.value)}>
          <option>Easy</option><option>Medium</option><option>Hard</option>
        </select>
        <button type="submit" className="button">{attempt ? 'Start a new quiz' : 'Start quiz'}</button>
      </form>
      {question && (
        <form className="review-content" onSubmit={submitAnswer}>
          <p>{attempt.difficulty} · Question {index + 1} of {attempt.questions.length}</p>
          <fieldset disabled={checked}>
            <legend ref={questionHeading} tabIndex={-1}>{question.prompt}</legend>
            {question.choices.map(choice => (
              <label className="review-option" key={choice}>
                <input type="radio" name="quiz-answer" required checked={selected === choice}
                  onChange={() => setSelected(choice)} />
                {choice}
              </label>
            ))}
          </fieldset>
          {checked ? (
            <div>
              <p role="status">{selected === question.correct ? 'Correct.' : `The answer is: ${question.correct}.`}</p>
              {finished
                ? <div className="quiz-summary">
                  <p role="status" ref={answerDestination} tabIndex={-1}><strong>Quiz complete.</strong> You got {score} of {attempt.questions.length} correct.
                    {' '}{score === attempt.questions.length ? 'You got every question right!'
                      : score / attempt.questions.length >= 0.6 ? 'Good work. Try the questions you missed to build on it.'
                        : 'Every attempt helps. Revisit a lesson, then try again.'}</p>
                  {missed.length > 0 && <>
                    <button type="button" className="button" onClick={() => resetQuiz(attempt.difficulty,
                      shuffle(missed).map(item => ({ ...item, choices: shuffle(item.choices) })))}>
                      Retry the questions I missed
                    </button>
                    <h3>Lessons to revisit</h3>
                    <ul>
                      {missedLessons.map(item => (
                        <li key={item.lessonId}><button type="button" className="button outline"
                          onClick={() => onOpenLesson(item.lessonId)}>{item.lessonTitle}</button></li>
                      ))}
                    </ul>
                  </>}
                </div>
                : <button type="button" className="button" ref={answerDestination} onClick={() => {
                  setIndex(index + 1);
                  setSelected('');
                }}>Next question</button>}
            </div>
          ) : <button type="submit" className="button" disabled={!selected}>Check answer</button>}
        </form>
      )}
    </>
  );
}

export default function StudyReview({ courses, progress, mode, onOpenCourses, onOpenLesson, initialCourseId }) {
  const completed = new Set(progress.completed ?? []);
  const available = courses.flatMap(course => {
    const entries = course.lessons.flatMap(lesson => {
      const entry = lesson.starter && reviewQuestions[lesson.starter.courseId]?.[lesson.starter.index];
      return entry && completed.has(lesson.id) ? [{ ...entry, lessonTitle: lesson.title, lessonId: lesson.id }] : [];
    });
    return entries.length ? [{ course, entries }] : [];
  });
  const [courseId, setCourseId] = useState(initialCourseId ?? '');
  const selection = available.find(item => item.course.id === courseId) ?? available[0];

  if (!selection) {
    return (
      <section className="student-card course-reader">
        <h2>Complete a lesson to unlock review material</h2>
        <p>Flashcards and quizzes use lessons you’ve completed.</p>
        <button className="button" type="button" onClick={onOpenCourses}>Browse courses</button>
      </section>
    );
  }

  const { course, entries } = selection;
  const completedCount = course.lessons.filter(lesson => completed.has(lesson.id)).length;
  const cards = entries.flatMap(({ cards, lessonTitle }) => cards.map(card => ({ card, lessonTitle })));

  return (
    <section className="student-card course-reader" aria-labelledby="review-course-heading">
      <h2 id="review-course-heading">Choose a course to review</h2>
      <div className="review-controls">
        <label htmlFor="review-course">Course</label>
        <select id="review-course" value={course.id} onChange={event => setCourseId(event.target.value)}>
          {available.map(({ course: item }) => <option value={item.id} key={item.id}>{item.title}</option>)}
        </select>
      </div>
      <p><strong>{completedCount} of {course.lessons.length} lessons complete</strong></p>
      <p>Review unlocked for {entries.length} of {course.lessons.length} lessons. Completing a lesson unlocks its review material.</p>
      {mode === 'flashcards'
        ? <Flashcards key={course.id} entries={cards} />
        : <Quiz key={course.id} entries={entries} onOpenLesson={lessonId => onOpenLesson(course.id, lessonId)} />}
    </section>
  );
}
