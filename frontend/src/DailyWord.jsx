import React, { useEffect, useState } from 'react';
import { courses, viewedLessons } from './StarterCourse.jsx';
import dictionaryUrl from '../node_modules/word-list/words.txt?url';

let dictionaryRequest;

function loadDictionary() {
  dictionaryRequest ??= fetch(dictionaryUrl).then(response => {
    if (!response.ok) throw new Error('Could not load dictionary');
    return response.text();
  }).then(text => new Set(text.split(/\r?\n/))).catch(error => {
    dictionaryRequest = undefined;
    throw error;
  });
  return dictionaryRequest;
}

const wordsByCourse = {
  'computer-science': [
    [['route', 'The path a map app suggests.'], ['traffic', 'Information that can change the path a map app suggests.']],
    [['largest', 'The number you keep after comparing it with all the others.'], ['compare', 'Check two numbers to see which is greater.']],
    [['program', 'Instructions expressed in a language a computer can run.'], ['display', 'Show a result to the person using the program.']],
    [['hardware', 'The physical equipment in a computer system.'], ['software', 'Programs and instructions that run on computer equipment.']],
    [['debugging', 'Finding the cause of a program error and checking the fix.'], ['result', 'What a calculation produces.']],
  ],
  'problem-solving': [
    [['goal', 'A description of what success looks like.'], ['timer', 'A tool that can tell you when ten minutes are up.']],
    [['reminder', 'The message a study timer should show when it reaches zero.'], ['duration', 'The length of time you ask a timer to count.']],
    [['countdown', 'The reusable part that measures how much time is left.'], ['message', 'The text that can be different for a study timer and a break timer.']],
    [['pattern', 'Something that repeats or follows a rule.'], ['schedule', 'A plan that says when reminders happen.']],
    [['feature', 'A particular function or capability of an app.'], ['alarm', 'The signal a timer can give when it ends.']],
  ],
  'data-structures': [
    [['playlist', 'An ordered list of songs.'], ['position', 'Where an item sits in a list.']],
    [['queue', 'An ordered collection where the first arrival is served first.'], ['front', 'The part of a queue where the next item leaves.']],
    [['contact', 'An entry you might look up by a name or an ID.'], ['unique', 'A key with this property identifies just one entry.']],
    [['stack', 'A structure that removes the most recently added item first.'], ['undo', 'Reverse a recent change.']],
    [['collection', 'A group of items stored together.'], ['choices', 'The options that students picked in the poll.']],
  ],
};

const maxGuesses = 6;

function localDay() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
}

function dailyWords(progress) {
  return courses.flatMap(course => viewedLessons(progress.courses?.[course.id]).flatMap(index =>
    (wordsByCourse[course.id][index] ?? []).map(([word, clue]) => ({
      word, clue, course: course.title, lesson: course.lessons[index][0],
    })),
  ));
}

function restoreGame(key, day, fallback) {
  const game = JSON.parse(window.localStorage.getItem(key));
  if (game?.day === day && /^[a-z]+$/.test(game.puzzle?.word ?? '') && Array.isArray(game.guesses)) {
    return game;
  }
  return fallback;
}

function letterFeedback(guess, word) {
  const remaining = [...word].filter((letter, index) => letter !== guess[index]);
  return [...guess].map((letter, index) => {
    if (letter === word[index]) return 'exact';
    const match = remaining.indexOf(letter);
    if (match === -1) return 'absent';
    remaining.splice(match, 1);
    return 'elsewhere';
  });
}

const feedbackLabels = {
  exact: 'Right spot',
  elsewhere: 'Wrong spot',
  absent: 'No match',
};

const feedbackSymbols = { exact: '✓', elsewhere: '↔', absent: '–' };

function DailyPuzzle({ accountId, day, puzzle }) {
  const storageKey = `focuslearn.daily-word.${accountId}`;
  const [game, setGame] = useState(() => {
    const initial = { day, puzzle, guesses: [] };
    try {
      return restoreGame(storageKey, day, initial);
    } catch {
      return initial;
    }
  });
  const [guess, setGuess] = useState('');
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(false);
  const { word, clue, course, lesson } = game.puzzle;
  const won = game.guesses.includes(word);
  const finished = won || game.guesses.length >= maxGuesses;

  useEffect(() => {
    try {
      const saved = restoreGame(storageKey, day, null);
      if (!saved) window.localStorage.setItem(storageKey, JSON.stringify(game));
    } catch {
      // The puzzle can still be played for the current visit.
    }
  }, [storageKey, day, game]);

  async function submit(event) {
    event.preventDefault();
    if (finished || checking) return;
    if (localDay() !== day) {
      setMessage('A new puzzle is available. Open Daily Word again to play.');
      return;
    }
    const entry = guess.trim().toLowerCase();
    if (!/^[a-z]+$/.test(entry) || entry.length !== word.length) {
      setMessage(`Enter exactly ${word.length} letters.`);
      return;
    }
    if (game.guesses.includes(entry)) {
      setMessage('You already tried that guess.');
      return;
    }
    if (entry !== word) {
      setChecking(true);
      setMessage('');
      try {
        const dictionary = await loadDictionary();
        if (!dictionary.has(entry)) {
          setMessage('That word isn’t in the dictionary. Try another word.');
          return;
        }
      } catch {
        setMessage('Could not load the dictionary. Try checking your guess again.');
        return;
      } finally {
        setChecking(false);
      }
      if (localDay() !== day) return;
    }
    const updated = { ...game, guesses: [...game.guesses, entry] };
    setGame(updated);
    setGuess('');
    const result = entry === word || updated.guesses.length === maxGuesses
      ? '' : letterFeedback(entry, word).map((state, index) =>
        `${entry[index].toUpperCase()}: ${feedbackLabels[state]}`,
      ).join('. ');
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(updated));
      setMessage(result);
    } catch {
      setMessage('This browser could not save your attempt.');
    }
  }

  return (
    <section className="student-card daily-word-card" aria-labelledby="daily-word-clue">
      <p className="daily-word-source">{course} · {lesson}</p>
      <h2 id="daily-word-clue">Clue</h2>
      <p>{clue}</p>
      <p><strong>{word.length} letters</strong> · {game.guesses.length} of {maxGuesses} guesses used</p>
      <ul className="daily-word-legend" aria-label="Letter feedback key">
        {Object.entries(feedbackLabels).map(([state, label]) => (
          <li key={state}><span data-result={state} aria-hidden="true">{feedbackSymbols[state]}</span>{label}</li>
        ))}
      </ul>
      <ol className="daily-word-board" aria-label="Guess board" style={{ '--word-length': word.length }}>
        {Array.from({ length: maxGuesses }, (_, row) => {
          const entry = game.guesses[row];
          const states = entry ? letterFeedback(entry, word) : null;
          const letters = entry ?? (row === game.guesses.length && !finished ? guess.toLowerCase() : '');
          return (
            <li className="daily-word-row" key={row} aria-hidden={!entry}>
              <span className="visually-hidden">Guess {row + 1}</span>
              {Array.from({ length: word.length }, (_, column) => {
                const state = states?.[column];
                const letter = letters[column]?.toUpperCase();
                return (
                  <span className="daily-word-tile" data-result={state} key={column}>
                    <span>{letter}</span>
                    {state && <>
                      <small aria-hidden="true">{feedbackSymbols[state]}</small>
                      <span className="visually-hidden">, {feedbackLabels[state]}. </span>
                    </>}
                  </span>
                );
              })}
            </li>
          );
        })}
      </ol>
      {!finished && (
        <form className="daily-word-form" onSubmit={submit} noValidate>
          <label htmlFor="daily-guess">Your guess</label>
          <input id="daily-guess" name="guess" type="text" autoComplete="off" autoCapitalize="none"
            spellCheck={false} maxLength={word.length} value={guess} readOnly={checking}
            onChange={event => setGuess(event.target.value.replace(/[^a-z]/gi, ''))} />
          <button className="button" type="submit" disabled={checking}>{checking ? 'Checking…' : 'Check guess'}</button>
        </form>
      )}
      <p role="status">{finished
        ? `${won ? 'You found the word' : 'Today’s word was'} ${word.toUpperCase()}. Come back tomorrow for the next puzzle. ${message}`.trim()
        : message}</p>
    </section>
  );
}

export default function DailyWord({ accountId, progress, onOpenCourses }) {
  const [day, setDay] = useState(localDay);

  useEffect(() => {
    const refreshDay = () => setDay(localDay());
    const timer = window.setInterval(refreshDay, 15_000);
    window.addEventListener('focus', refreshDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshDay);
    };
  }, []);

  const pool = dailyWords(progress);
  if (!pool.length) {
    return (
      <section className="student-card daily-word-card">
        <h2>View a lesson to unlock Daily Word</h2>
        <p>Today’s puzzle will use a word from a lesson you’ve opened.</p>
        <button className="button" type="button" onClick={onOpenCourses}>Browse courses</button>
      </section>
    );
  }

  const offset = [...accountId].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 0);
  const puzzle = pool[(day + offset) % pool.length];
  return <DailyPuzzle key={day} accountId={accountId} day={day} puzzle={puzzle} />;
}
