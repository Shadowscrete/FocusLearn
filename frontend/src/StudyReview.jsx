import React, { useState } from 'react';
import { courses, viewedLessons } from './StarterCourse.jsx';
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
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const { card: [question, answer], lessonTitle } = entries[index];

  function move(nextIndex) {
    setIndex(nextIndex);
    setShowAnswer(false);
  }

  return (
    <div className="review-content">
      <p>Card {index + 1} of {entries.length} · {lessonTitle}</p>
      <button className="flashcard" type="button" data-flipped={showAnswer}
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
      <nav aria-label="Flashcard navigation">
        <button type="button" className="button outline" disabled={index === 0}
          onClick={() => move(index - 1)}>Previous card</button>
        <button type="button" className="button outline" disabled={index === entries.length - 1}
          onClick={() => move(index + 1)}>Next card</button>
      </nav>
    </div>
  );
}

function Quiz({ entries }) {
  const [difficulty, setDifficulty] = useState('Easy');
  const [attempt, setAttempt] = useState(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState('');
  const question = attempt?.questions[index];

  function startQuiz(event) {
    event.preventDefault();
    const questions = shuffle(entries.map(entry => {
      const [prompt, correct, ...incorrect] = entry[difficulty];
      return { prompt, correct, choices: shuffle([correct, ...incorrect]) };
    }));
    setAttempt({ difficulty, questions });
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
            <legend>{question.prompt}</legend>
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
              {index + 1 === attempt.questions.length
                ? <p><strong>Quiz complete.</strong> You got {score} of {attempt.questions.length} correct.</p>
                : <button type="button" className="button" onClick={() => {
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

export default function StudyReview({ progress, mode, onOpenCourses }) {
  const available = courses.filter(course => viewedLessons(progress.courses?.[course.id]).length > 0);
  const [courseId, setCourseId] = useState('');
  const course = available.find(item => item.id === courseId) ?? available[0];

  if (!course) {
    return (
      <section className="student-card course-reader">
        <h2>Open a lesson to start reviewing</h2>
        <p>Review material appears here as you view lessons in each course.</p>
        <button className="button" type="button" onClick={onOpenCourses}>Browse courses</button>
      </section>
    );
  }

  const record = progress.courses[course.id];
  const viewed = viewedLessons(record);
  const completedCount = record.completed?.length ?? 0;
  const entries = reviewQuestions[course.id].flatMap((entry, index) =>
    viewed.includes(index) ? [{ ...entry, lessonTitle: course.lessons[index][0] }] : [],
  );
  const cards = entries.flatMap(({ cards, lessonTitle }) => cards.map(card => ({ card, lessonTitle })));

  return (
    <section className="student-card course-reader" aria-labelledby="review-course-heading">
      <h2 id="review-course-heading">Choose a course to review</h2>
      <div className="review-controls">
        <label htmlFor="review-course">Course</label>
        <select id="review-course" value={course.id} onChange={event => setCourseId(event.target.value)}>
          {available.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}
        </select>
      </div>
      <p><strong>{completedCount} of {course.lessons.length} lessons complete</strong></p>
      <p>Review unlocked for {entries.length} of {course.lessons.length} lessons. Opening a lesson unlocks its review material.</p>
      {mode === 'flashcards'
        ? <Flashcards key={course.id} entries={cards} />
        : <Quiz key={course.id} entries={entries} />}
    </section>
  );
}
