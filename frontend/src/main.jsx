import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fredoka';
import './style.css';

const featurePreviews = [
  {
    label: 'Example course',
    heading: 'Meet the solar system',
    description: 'The Sun is a star. Eight planets travel around it.',
    detail: (
      <>
        <label htmlFor="lesson-progress">Lesson progress</label>
        <progress id="lesson-progress" value="1" max="3">1 of 3</progress>
        <p className="progress-note">1 of 3 steps complete</p>
      </>
    ),
  },
  {
    label: 'Focus Mode',
    heading: 'One idea at a time',
    description: 'Focus Mode hides menus and other distractions so you can give the lesson your full attention.',
    detail: <p className="preview-detail">Just the lesson on screen</p>,
  },
  {
    label: 'Daily Streak',
    heading: '3 study days in a row',
    description: 'See how many days in a row you’ve studied. Even a short lesson counts.',
    detail: <p className="preview-detail">Monday, Tuesday, Wednesday</p>,
  },
];

function FeaturePreview() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex(index => (index + 1) % featurePreviews.length);
    }, 3000);

    return () => window.clearInterval(timer);
  }, []);

  const { label, heading, description, detail } = featurePreviews[activeIndex];
  const previous = featurePreviews[(activeIndex + featurePreviews.length - 1) % featurePreviews.length];
  const next = featurePreviews[(activeIndex + 1) % featurePreviews.length];

  return (
    <div className="preview-stack" aria-live="off">
      <div className="preview-peek preview-peek-previous" aria-hidden="true">{previous.label}</div>
      <div className="preview-peek preview-peek-next" aria-hidden="true">{next.label}</div>
      <div className="preview">
        <p className="label">{label}</p>
        <h2>{heading}</h2>
        <p>{description}</p>
        {detail}
      </div>
    </div>
  );
}

function SignUpForm() {
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setMessage('');
    setStatus('pending');
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const result = await response.json().catch(() => null);
      setMessage(result?.message || 'Could not create your account. Please try again.');
      setStatus(response.ok ? 'success' : 'error');
    } catch {
      setMessage('Could not reach FocusLearn. Please try again.');
      setStatus('error');
    }
  }

  return (
    <>
      {status !== 'success' && (
        <form className="signup-form" onSubmit={submit}>
          <label htmlFor="signup-username">Username</label>
          <input id="signup-username" name="username" autoComplete="username" required minLength={3} maxLength={50} />
          <label htmlFor="signup-email">Email</label>
          <input id="signup-email" name="email" type="email" autoComplete="email" required maxLength={254} />
          <label htmlFor="signup-password">Password</label>
          <p id="password-hint">Use 12 to 128 characters.</p>
          <input id="signup-password" name="password" type="password" autoComplete="new-password"
            aria-describedby="password-hint" required minLength={12} maxLength={128} />
          <button className="button" disabled={status === 'pending'}>
            {status === 'pending' ? 'Creating your account…' : 'Create my account'}
          </button>
        </form>
      )}
      <p role="status">{message}</p>
    </>
  );
}

function LoginForm() {
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(session => { if (session) setUsername(session.username); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
      const result = await response.json();
      if (response.ok) setUsername(result.username);
      else setMessage(result.message || 'Could not log in. Please try again.');
    } catch {
      setMessage('Could not reach FocusLearn. Please try again.');
    } finally {
      setPending(false);
    }
  }

  async function logout() {
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error('Logout failed');
      setUsername('');
      setMessage('You’re logged out.');
    } catch {
      setMessage('Could not log out. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {username ? (
        <>
          <p role="status">You’re signed in as {username}.</p>
          <button className="button" type="button" onClick={logout} disabled={pending}>Log out</button>
        </>
      ) : (
        <form className="signup-form" onSubmit={submit}>
          <label htmlFor="login-email">Email</label>
          <input id="login-email" name="email" type="email" autoComplete="username" required maxLength={254} />
          <label htmlFor="login-password">Password</label>
          <input id="login-password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
          <button className="button" disabled={pending}>{pending ? 'Logging in…' : 'Log in'}</button>
        </form>
      )}
      <p role="status">{message}</p>
    </>
  );
}

function AuthPage() {
  const isLogin = new URLSearchParams(window.location.search).get('mode') === 'login';
  const heading = isLogin ? 'Log in to FocusLearn' : 'Create your account';
  document.title = `${heading} | FocusLearn`;

  return (
    <main className="auth-page">
      <a className="auth-exit" href="/" aria-label="Back to the FocusLearn landing page">×</a>
      <section className="auth-panel" aria-labelledby="auth-heading">
        <p className="brand">FocusLearn<span>.</span></p>
        <h1 id="auth-heading">{heading}</h1>
        {isLogin ? (
          <LoginForm />
        ) : (
          <>
            <p>Save your progress and pick up where you left off.</p>
            <SignUpForm />
          </>
        )}
        <p className="auth-switch">
          {isLogin ? 'New to FocusLearn? ' : 'Already have an account? '}
          <a href={isLogin ? '/auth' : '/auth?mode=login'}>
            {isLogin ? 'Create an account' : 'Log in'}
          </a>
        </p>
      </section>
    </main>
  );
}

function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="wrap header">
        <a className="brand" href="#main">FocusLearn<span>.</span></a>
        <nav aria-label="Main navigation">
          <a href="#discover">Discover</a>
          <a href="#how-it-works">How it works</a>
          <a className="button outline" href="/auth">Get started</a>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>Learn a little.<br />Make it stick.</h1>
              <p>Study in short, clear steps. Make the page easier to read and take breaks whenever you need them.</p>
              <a className="button" href="#discover">Discover FocusLearn</a>
            </div>
            <FeaturePreview />
          </div>
        </section>
        <section id="discover" className="wrap section">
          <h2>Make study time work for you</h2>
          <div className="cards">
            <article><h3>Short lessons</h3><p>Focus on one idea at a time.</p></article>
            <article><h3>Readable pages</h3><p>Adjust text size, spacing, and colors to suit you.</p></article>
            <article><h3>Visible progress</h3><p>See what you finished and where to pick up.</p></article>
            <article><h3>Focus Mode</h3><p>Hide menus and other distractions while you study.</p></article>
            <article><h3>Daily Streak</h3><p>See how many days in a row you studied.</p></article>
            <article><h3>Flashcards</h3><p>Try to recall an answer, then flip the card to check it.</p></article>
          </div>
        </section>
        <section id="how-it-works" className="how-it-works" aria-labelledby="how-heading">
          <div className="wrap section">
            <h2 id="how-heading">How it works</h2>
            <ol className="study-steps" role="list">
              <li>
                <span className="step-number">1</span>
                <h3>Pick a course</h3>
                <p>Choose a topic you’re curious about. Start with one short lesson.</p>
              </li>
              <li>
                <span className="step-number">2</span>
                <h3>Find your focus</h3>
                <p>Turn on Focus Mode to hide menus. Take a break whenever you need one.</p>
              </li>
              <li>
                <span className="step-number">3</span>
                <h3>Pick up where you left off</h3>
                <p>See which pages you finished and find your next step when you come back.</p>
              </li>
            </ol>
          </div>
        </section>
        <section id="account" className="wrap section">
          <h2>Ready to take your first step?</h2>
          <p>Create a free account to save your progress and pick up where you left off.</p>
          <a className="button" href="/auth">Create an account</a>
        </section>
      </main>
      <footer><div className="wrap footer"><a className="brand" href="#main">FocusLearn<span>.</span></a></div></footer>
    </>
  );
}

const isAuthPage = window.location.pathname.replace(/\/$/, '') === '/auth';
createRoot(document.getElementById('root')).render(isAuthPage ? <AuthPage /> : <App />);
