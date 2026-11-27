import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, BookOpen, CircleHelp, Flame, Focus, LayoutDashboard, Layers, Puzzle } from 'lucide-react';
import StarterCourse, { courseProgressKey, recentStarterCourse } from './StarterCourse.jsx';
import StudyReview from './StudyReview.jsx';
import DailyWord from './DailyWord.jsx';
import '@fontsource-variable/fredoka';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import './style.css';

const featurePreviews = [
  {
    accent: 'course',
    icon: BookOpen,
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
    accent: 'focus',
    icon: Focus,
    label: 'Focus Mode',
    heading: 'One idea at a time',
    description: 'Focus Mode hides menus and other distractions so you can give the lesson your full attention.',
    detail: <p className="preview-detail">Just the lesson on screen</p>,
  },
  {
    accent: 'streak',
    icon: Flame,
    label: 'Daily Streak',
    heading: '3 study days in a row',
    description: 'See how many days in a row you’ve studied. Even a short lesson counts.',
    detail: <p className="preview-detail">Monday, Tuesday, Wednesday</p>,
  },
];

const studyPages = {
  course: { label: 'Course', icon: BookOpen },
  flashcards: { label: 'Flashcards', icon: Layers },
  quiz: { label: 'Quiz', icon: CircleHelp },
};

function FeaturePreview() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex(index => (index + 1) % featurePreviews.length);
    }, 3000);

    return () => window.clearInterval(timer);
  }, [paused]);

  const { label, heading, description, detail, accent, icon: Icon } = featurePreviews[activeIndex];
  const previous = featurePreviews[(activeIndex + featurePreviews.length - 1) % featurePreviews.length];
  const next = featurePreviews[(activeIndex + 1) % featurePreviews.length];

  return (
    <div>
      <div className="preview-stack" id="feature-previews" aria-live="off">
        <div className="preview-peek preview-peek-previous" aria-hidden="true">{previous.label}</div>
        <div className="preview-peek preview-peek-next" aria-hidden="true">{next.label}</div>
        <div className="preview" data-accent={accent}>
          <p className="label"><span className="preview-icon"><Icon size={20} aria-hidden="true" /></span>{label}</p>
          <h2>{heading}</h2>
          <p>{description}</p>
          {detail}
        </div>
      </div>
      <button className="carousel-toggle" type="button" aria-controls="feature-previews"
        onClick={() => setPaused(current => !current)}>{paused ? 'Resume previews' : 'Pause previews'}</button>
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
      .then(session => {
        if (session?.role === 'STUDENT') window.location.replace('/student');
        else if (session) setUsername(session.username);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const body = JSON.stringify({
      ...values,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
      const result = await response.json();
      if (response.ok && result.role === 'STUDENT') window.location.replace('/student');
      else if (response.ok) setUsername(result.username);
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

const avatarNames = ['Pebble', 'Orbit', 'Sprout', 'Pixel', 'Comet', 'Nova'];

function avatarPath(name) {
  return `/avatars/${name.toLowerCase()}.svg`;
}

function ProfileSettings({ username, avatar, onAvatarChange, onUsernameChange }) {
  return (
    <>
      <div className="signup-form">
        <label htmlFor="profile-username">Username</label>
        <input id="profile-username" autoComplete="username" required minLength={3} maxLength={50}
          value={username} onChange={event => onUsernameChange(event.target.value)} />
      </div>
        <fieldset className="avatar-picker" aria-describedby="avatar-storage">
          <legend>Choose an avatar</legend>
          <p id="avatar-storage">Your choice is saved on this browser.</p>
          <div className="avatar-options">
            <label className="avatar-option">
              <input type="radio" name="profile-avatar" checked={!avatar} onChange={() => onAvatarChange('')} />
              <span className="student-account-avatar" aria-hidden="true">{Array.from(username)[0]?.toUpperCase()}</span>
              <span className="avatar-option-name">Initial</span>
            </label>
            {avatarNames.map(option => (
              <label className="avatar-option" key={option}>
                <input type="radio" name="profile-avatar" checked={avatar === option}
                  onChange={() => onAvatarChange(option)} />
                <img src={avatarPath(option)} alt="" width="44" height="44" />
                <span className="avatar-option-name">{option}</span>
              </label>
            ))}
          </div>
          <p className="avatar-credit"><a href="https://www.dicebear.com/styles/bottts/">Bottts avatars by Pablo Stanley via DiceBear</a></p>
        </fieldset>
    </>
  );
}

const defaultPreferences = { dark: false, dyslexia: false };
const settingsTabs = ['Profile', 'Preferences'];

function SettingsTabs({ tab, onTabChange }) {
  function navigateTabs(event, index) {
    const targets = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const next = settingsTabs[targets[event.key]];
    onTabChange(next);
    document.getElementById(`settings-tab-${next}`).focus();
  }

  return (
    <div className="profile-tabs" role="tablist" aria-label="Settings">
      {settingsTabs.map((name, index) => (
        <button key={name} id={`settings-tab-${name}`} type="button" role="tab"
          aria-selected={tab === name} aria-controls="settings-tab-panel" tabIndex={tab === name ? 0 : -1}
          onClick={() => onTabChange(name)} onKeyDown={event => navigateTabs(event, index)}>
          {name}
        </button>
      ))}
    </div>
  );
}

function PreferencesSettings({ preferences, onChange }) {
  return (
    <div className="preferences-list">
      <label className="preference-option">
        <span>Dark mode</span>
        <input className="visually-hidden" type="checkbox" role="switch" checked={preferences.dark}
          onChange={event => onChange('dark', event.target.checked)} />
        <span className="preference-switch" aria-hidden="true" />
      </label>
      <label className="preference-option">
        <span>Dyslexia mode</span>
        <input className="visually-hidden" type="checkbox" role="switch" checked={preferences.dyslexia}
          onChange={event => onChange('dyslexia', event.target.checked)} />
        <span className="preference-switch" aria-hidden="true" />
      </label>
      <p>These preferences are saved in this browser.</p>
    </div>
  );
}

function StudentDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [message, setMessage] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [accountPanel, setAccountPanel] = useState('');
  const [avatar, setAvatar] = useState('');
  const [settingsTab, setSettingsTab] = useState('Profile');
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [draft, setDraft] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [courseProgress, setCourseProgress] = useState({});
  const [initialCourseId, setInitialCourseId] = useState(null);
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/student-dashboard', { signal: controller.signal })
      .then(response => {
        if (response.status === 401 || response.status === 403) {
          window.location.replace('/auth?mode=login');
          return null;
        }
        if (!response.ok) throw new Error('Dashboard unavailable');
        return response.json();
      })
      .then(data => {
        if (!data) return;
        setDashboard(data);
        try {
          const saved = window.localStorage.getItem(`focuslearn.avatar.${data.accountId}`);
          if (avatarNames.includes(saved)) setAvatar(saved);
          const stored = JSON.parse(window.localStorage.getItem(`focuslearn.preferences.${data.accountId}`));
          if (stored) setPreferences({ dark: stored.dark === true, dyslexia: stored.dyslexia === true });
          const progress = JSON.parse(window.localStorage.getItem(courseProgressKey(data.accountId)));
          if (progress) setCourseProgress(progress);
        } catch {
          setMessage('Could not load your saved settings in this browser.');
        }
      })
      .catch(error => {
        if (error.name !== 'AbortError') setMessage('Could not load your dashboard. Refresh the page to try again.');
      });
    return () => controller.abort();
  }, []);

  async function saveSettings(event) {
    event.preventDefault();
    const username = draft.username.trim();
    if (username.length < 3 || username.length > 50) {
      setSettingsTab('Profile');
      setSettingsMessage('Enter a username of 3 to 50 characters.');
      return;
    }

    setSavingSettings(true);
    setSettingsMessage('');
    let usernameSaved = false;
    try {
      if (username !== dashboard.username) {
        const response = await fetch('/api/auth/student-profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username }),
        });
        if (response.status === 401 || response.status === 403) {
          window.location.replace('/auth?mode=login');
          return;
        }
        const result = await response.json().catch(() => null);
        if (!response.ok || !result) {
          setSettingsTab('Profile');
          setSettingsMessage(result?.message || 'Could not save your username. Please try again.');
          return;
        }
        setDashboard(current => ({ ...current, username: result.username }));
        setDraft(current => ({ ...current, username: result.username }));
        usernameSaved = true;
      }
    } catch {
      setSettingsMessage('Could not reach FocusLearn. Please try again.');
      return;
    } finally {
      setSavingSettings(false);
    }

    try {
      if (draft.avatar !== avatar) {
        window.localStorage.setItem(`focuslearn.avatar.${dashboard.accountId}`, draft.avatar);
        setAvatar(draft.avatar);
      }
      if (draft.preferences !== preferences) {
        window.localStorage.setItem(`focuslearn.preferences.${dashboard.accountId}`, JSON.stringify(draft.preferences));
        setPreferences(draft.preferences);
      }
    } catch {
      setSettingsMessage(usernameSaved
        ? 'Username saved. Could not save all browser settings.'
        : 'Could not save all settings in this browser.');
      return;
    }
    setSettingsMessage('Settings saved.');
  }

  async function logout() {
    setSigningOut(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error('Logout failed');
      window.location.replace('/');
    } catch {
      setMessage('Could not log out. Please try again.');
      setSigningOut(false);
    }
  }

  function updateCourseProgress(progress) {
    setCourseProgress(progress);
    try {
      window.localStorage.setItem(courseProgressKey(dashboard.accountId), JSON.stringify(progress));
    } catch {
      setMessage('Course progress could not be saved in this browser.');
    }
  }

  const course = recentStarterCourse(courseProgress) ?? dashboard?.recentCourse;

  function openStudyPage(page, courseId = null) {
    setFocusMode(false);
    setInitialCourseId(courseId);
    setAccountPanel(page);
    document.getElementById('student-main').focus();
  }

  function takeBreak() {
    updateCourseProgress(courseProgress);
    openStudyPage('');
  }

  return (
    <div className="student-layout" data-theme={preferences.dark ? 'dark' : undefined}
      data-reading-font={preferences.dyslexia ? 'dyslexia' : undefined}
      data-focus-mode={focusMode ? 'on' : undefined}>
      <a className="skip" href="#student-main">Skip to content</a>
      <header className="student-header" hidden={focusMode}>
        <a className="brand" href="/">FocusLearn<span>.</span></a>
        {dashboard && (
          <div className="student-header-actions">
          <button className="button outline daily-word-button" type="button"
            aria-current={accountPanel === 'daily-word' ? 'page' : undefined}
            onClick={() => openStudyPage('daily-word')}>
            <Puzzle size={19} aria-hidden="true" /> Daily Word
          </button>
          <details className="student-account" onKeyDown={event => {
            if (event.key === 'Escape') {
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary').focus();
            }
          }}>
            <summary>
              <span className="student-account-avatar" aria-hidden="true">
                {avatar ? <img src={avatarPath(avatar)} alt="" /> : Array.from(dashboard.username)[0]?.toUpperCase()}
              </span>
              <span className="student-account-name">{dashboard.username}</span>
              <span className="student-account-chevron" aria-hidden="true" />
            </summary>
            <div className="student-account-menu">
              <button type="button" onClick={event => {
                if (accountPanel !== 'settings') {
                  setDraft({ username: dashboard.username, avatar, preferences });
                  setSettingsMessage('');
                  setSettingsTab('Profile');
                }
                setAccountPanel('settings');
                event.currentTarget.closest('details').open = false;
              }}>Settings</button>
              <button type="button" onClick={event => {
                setAccountPanel('help');
                event.currentTarget.closest('details').open = false;
              }}>Help</button>
              <button type="button" onClick={logout} disabled={signingOut}>
                {signingOut ? 'Logging out…' : 'Log out'}
              </button>
            </div>
          </details>
          </div>
        )}
      </header>
      <aside className="student-sidebar" hidden={focusMode}>
        <nav aria-label="Study tools">
          <button type="button" aria-current={accountPanel ? undefined : 'page'}
            onClick={() => openStudyPage('')}><LayoutDashboard size={19} aria-hidden="true" />Dashboard</button>
          {Object.entries(studyPages).map(([page, { label, icon: Icon }]) => (
            <button key={page} type="button" data-study-page={page} aria-current={accountPanel === page ? 'page' : undefined}
              onClick={() => openStudyPage(page)}><Icon size={19} aria-hidden="true" />{label}</button>
          ))}
        </nav>
      </aside>
      <main id="student-main" className="student-main" tabIndex={-1}>
        {!focusMode && <h1>{accountPanel === 'daily-word' ? 'Daily Word'
          : studyPages[accountPanel]?.label ?? (dashboard ? `Welcome, ${dashboard.username}` : 'Student dashboard')}</h1>}
        <p role="status">{message || (!dashboard ? 'Loading your dashboard…' : '')}</p>
        {dashboard && accountPanel === 'course' && (
          <StarterCourse key={initialCourseId ?? 'catalog'} initialCourseId={initialCourseId}
            progress={courseProgress} onProgressChange={updateCourseProgress}
            focusMode={focusMode} onToggleFocus={() => setFocusMode(current => !current)} onTakeBreak={takeBreak} />
        )}
        {dashboard && (accountPanel === 'flashcards' || accountPanel === 'quiz') && (
          <StudyReview key={accountPanel} progress={courseProgress} mode={accountPanel}
            onOpenCourses={() => openStudyPage('course')} />
        )}
        {dashboard && accountPanel === 'daily-word' && (
          <DailyWord accountId={dashboard.accountId} progress={courseProgress} onOpenCourses={() => openStudyPage('course')} />
        )}
        {(accountPanel === 'settings' || accountPanel === 'help') && (
          <section className="student-card student-account-panel" aria-labelledby="account-panel-title">
            <h2 id="account-panel-title">{accountPanel === 'settings' ? 'Settings' : 'Help'}</h2>
            {accountPanel === 'settings'
              ? <form noValidate onSubmit={saveSettings}>
                <SettingsTabs tab={settingsTab} onTabChange={setSettingsTab} />
                <fieldset className="settings-fields" disabled={savingSettings}
                  id="settings-tab-panel" role="tabpanel" aria-labelledby={`settings-tab-${settingsTab}`}>
                  {settingsTab === 'Profile'
                    ? <ProfileSettings username={draft.username} avatar={draft.avatar}
                      onAvatarChange={avatar => setDraft(current => ({ ...current, avatar }))}
                      onUsernameChange={username => setDraft(current => ({ ...current, username }))} />
                    : <PreferencesSettings preferences={draft.preferences} onChange={(name, value) =>
                      setDraft(current => ({ ...current, preferences: { ...current.preferences, [name]: value } }))} />}
                </fieldset>
                <p role="status">{settingsMessage}</p>
                <button className="button" disabled={savingSettings}>{savingSettings ? 'Saving…' : 'Save'}</button>
              </form>
              : <>
                <p>Log in each day to build your streak. Course progress appears here after you open a lesson.</p>
                <button className="button outline" type="button" onClick={() => setAccountPanel('')}>Close</button>
              </>}
          </section>
        )}
        {dashboard && !accountPanel && (
          <div className="student-cards">
            <section className="student-card streak-card">
              <h2 className="dashboard-card-title"><span className="dashboard-card-icon"><Flame size={23} aria-hidden="true" /></span>Daily streak</h2>
              <p className="streak-number">{dashboard.currentStreak} {dashboard.currentStreak === 1 ? 'day' : 'days'}</p>
              {dashboard.longestStreak > 0 ? (
                <dl className="streak-record">
                  <dt>Longest streak</dt>
                  <dd>{dashboard.longestStreak} {dashboard.longestStreak === 1 ? 'day' : 'days'}</dd>
                </dl>
              ) : <p>Log in on consecutive days to build a streak.</p>}
            </section>
            <section className="student-card keep-learning-card">
              <h2 className="dashboard-card-title"><span className="dashboard-card-icon"><BookOpen size={23} aria-hidden="true" /></span>Keep learning</h2>
              {course ? (
                <>
                  <h3>{course.title}</h3>
                  <p>Pick up where you left off. One page at a time is enough.</p>
                  <label htmlFor="course-progress">Course progress</label>
                  <progress id="course-progress" value={course.completedPages} max={course.totalPages} />
                  <p>{course.completedPages} of {course.totalPages} pages complete</p>
                </>
              ) : <p>Your most recent course will appear here after you open a lesson.</p>}
              <button className="keep-learning-link" type="button"
                onClick={() => openStudyPage('course', course?.id ?? null)}>
                {course?.id ? 'Open course' : 'Browse courses'} <ArrowRight size={18} aria-hidden="true" />
              </button>
            </section>
          </div>
        )}
      </main>
    </div>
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

const pagePath = window.location.pathname.replace(/\/$/, '');
if (pagePath === '/student') document.title = 'Student dashboard | FocusLearn';
createRoot(document.getElementById('root')).render(
  pagePath === '/auth' ? <AuthPage /> : pagePath === '/student' ? <StudentDashboard /> : <App />,
);
