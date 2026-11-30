import React, { useEffect, useRef, useState } from 'react';

export function splitSentences(paragraph) {
  return typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter('en', { granularity: 'sentence' }).segment(paragraph), item => item.segment)
    : [paragraph];
}

export default function LessonSpeech({ paragraphs, rate, onRateChange, onSentenceChange }) {
  const speech = window.speechSynthesis;
  const supported = Boolean(speech && window.SpeechSynthesisUtterance);
  const [playback, setPlayback] = useState('idle');
  const [message, setMessage] = useState('');
  const activeUtterance = useRef(null);

  useEffect(() => () => {
    if (activeUtterance.current) {
      activeUtterance.current = null;
      speech.cancel();
    }
    onSentenceChange(null, null);
  }, [speech, onSentenceChange]);

  function start() {
    const voices = speech.getVoices().filter(voice => voice.localService && /^en(?:[-_]|$)/i.test(voice.lang));
    const voice = voices.find(voice => voice.default) ?? voices[0];
    if (!voice) {
      onSentenceChange(null, null);
      setMessage('No local English read-aloud voice is available on this device.');
      return;
    }

    const sentences = paragraphs.flatMap((paragraph, paragraphIndex) =>
      splitSentences(paragraph).map((text, sentenceIndex) => ({ text, paragraphIndex, sentenceIndex })));
    setMessage('');
    setPlayback('playing');

    function finish(message) {
      activeUtterance.current = null;
      onSentenceChange(null, null);
      setPlayback('idle');
      setMessage(message);
    }

    function readSentence(index) {
      const { text, paragraphIndex, sentenceIndex } = sentences[index];
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = Number(rate);
      activeUtterance.current = utterance;
      utterance.onstart = () => {
        if (activeUtterance.current === utterance) onSentenceChange(paragraphIndex, sentenceIndex);
      };
      utterance.onend = () => {
        if (activeUtterance.current !== utterance) return;
        if (index + 1 < sentences.length) readSentence(index + 1);
        else finish('Reading finished.');
      };
      utterance.onerror = () => {
        if (activeUtterance.current === utterance) finish('Could not read the lesson aloud. Try again.');
      };
      speech.speak(utterance);
    }

    if (speech.paused) speech.resume();
    readSentence(0);
  }

  function togglePause() {
    if (playback === 'paused') {
      speech.resume();
      setPlayback('playing');
    } else {
      speech.pause();
      setPlayback('paused');
    }
  }

  function stop() {
    activeUtterance.current = null;
    speech.cancel();
    onSentenceChange(null, null);
    setPlayback('idle');
    setMessage('Reading stopped.');
  }

  if (!supported) return <p>Read aloud is unavailable in this browser.</p>;

  return (
    <section className="lesson-speech" aria-label="Read aloud controls">
      <div className="lesson-speech-controls">
        <button className="button outline" type="button" onClick={playback === 'idle' ? start : togglePause}>
          {playback === 'idle' ? 'Read aloud' : playback === 'paused' ? 'Resume' : 'Pause'}
        </button>
        <button className="button outline" type="button" onClick={stop} disabled={playback === 'idle'}>Stop</button>
        <label htmlFor="lesson-speech-rate">Reading speed</label>
        <select id="lesson-speech-rate" value={rate} disabled={playback !== 'idle'}
          onChange={event => onRateChange(event.target.value)}>
          <option value="0.75">Slower</option>
          <option value="1">Normal</option>
          <option value="1.25">Faster</option>
        </select>
      </div>
      <p role="status">{message || (playback === 'paused' ? 'Reading paused.' : playback === 'playing' ? 'Reading aloud.' : '')}</p>
    </section>
  );
}
