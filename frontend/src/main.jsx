import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, BookOpen, CircleHelp, Flame, Focus, LayoutDashboard, Layers, Puzzle } from 'lucide-react';
import StarterCourse from './StarterCourse.jsx';
import { catalogCourses, courseForLesson, courseProgressKey, recordLesson, restoreBreak, restoreCourseProgress,
  resumeLesson } from './courseCatalog.js';
import StudyReview from './StudyReview.jsx';
import DailyWord from './DailyWord.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import '@fontsource-variable/fredoka';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import './style.css';
import './admin.css';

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
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex(index => (index + 1) % featurePreviews.length);
    }, 10000);

    return () => window.clearInterval(timer);
  }, []);

  const { label, heading, description, detail, accent, icon: Icon } = featurePreviews[activeIndex];
  const previous = featurePreviews[(activeIndex + featurePreviews.length - 1) % featurePreviews.length];
  const next = featurePreviews[(activeIndex + 1) % featurePreviews.length];

  return (
    <div>
      <div className="preview-stack" aria-live="off">
        <div className="preview-peek preview-peek-previous" aria-hidden="true">{previous.label}</div>
        <div className="preview-peek preview-peek-next" aria-hidden="true">{next.label}</div>
        <div className="preview" data-accent={accent}>
          <p className="label"><span className="preview-icon"><Icon size={20} aria-hidden="true" /></span>{label}</p>
          <h2>{heading}</h2>
          <p>{description}</p>
          {detail}
        </div>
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
        body: JSON.stringify({ ...values, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      const result = await response.json().catch(() => null);
      if (response.ok) {
        window.location.replace('/onboarding');
        return;
      }
      setMessage(result?.message || 'Could not create your account. Please try again.');
      setStatus('error');
    } catch {
      setMessage('Could not reach FocusLearn. Please try again.');
      setStatus('error');
    }
  }

  return (
    <>
      <form className="signup-form" onSubmit={submit}>
          <label htmlFor="signup-username">Username</label>
          <input id="signup-username" name="username" autoComplete="username" required minLength={3} maxLength={18} />
          <label htmlFor="signup-email">Email</label>
          <input id="signup-email" name="email" type="email" autoComplete="email" required maxLength={254} />
          <label htmlFor="signup-password">Password</label>
          <input id="signup-password" name="password" type="password" autoComplete="new-password"
            aria-describedby="password-hint" required minLength={8} maxLength={128}
            pattern={String.raw`(?=.*\p{Lu})(?=.*\p{Ll})(?=.*\p{Nd})(?=.*[\p{P}\p{S}]).*`} />
          <p id="password-hint">Use at least 8 characters, including an uppercase letter, a lowercase letter, a number, and a symbol.</p>
          <button className="button" disabled={status === 'pending'}>
            {status === 'pending' ? 'Creating your account…' : 'Create my account'}
          </button>
      </form>
      <p role="status">{message}</p>
    </>
  );
}

function studentPath(session) {
  return session.onboardingStage === 'setup' ? '/onboarding' : '/student';
}

function signedInPath(session) {
  if (session.role === 'ADMIN') return '/admin';
  if (session.role === 'STUDENT') return studentPath(session);
  return null;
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
        if (!session) return;
        const path = signedInPath(session);
        if (path) window.location.replace(path);
        else setUsername(session.username);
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
    const signal = AbortSignal.timeout(12000);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal,
      });
      const result = await response.json();
      if (response.ok) {
        const path = signedInPath(result);
        if (path) window.location.replace(path);
        else setUsername(result.username);
      } else setMessage(result.message || 'Could not log in. Please try again.');
    } catch {
      setMessage(signal.aborted ? 'Sign-in timed out. Please try again.' : 'Could not reach FocusLearn. Please try again.');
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

function AvatarPicker({ username, avatar, onChange }) {
  const showInitial = username !== undefined;
  return (
    <fieldset className="avatar-picker">
      <legend>{showInitial ? 'Choose an avatar' : 'Choose a free avatar'}</legend>
      {showInitial && <p>Your choice is saved on this browser.</p>}
      <div className="avatar-options">
        {showInitial && (
          <label className="avatar-option">
            <input type="radio" name="profile-avatar" checked={!avatar} onChange={() => onChange('')} />
            <span className="student-account-avatar" aria-hidden="true">{Array.from(username)[0]?.toUpperCase()}</span>
            <span className="avatar-option-name">Initial</span>
          </label>
        )}
        {avatarNames.map(option => (
          <label className="avatar-option" key={option}>
            <input type="radio" name="profile-avatar" checked={avatar === option}
              required={!showInitial} onChange={() => onChange(option)} />
            <img src={avatarPath(option)} alt="" width="44" height="44" />
            <span className="avatar-option-name">{option}</span>
          </label>
        ))}
      </div>
      <p className="avatar-credit"><a href="https://www.dicebear.com/styles/bottts/">Bottts avatars by Pablo Stanley via DiceBear</a></p>
    </fieldset>
  );
}

function ProfileSettings({ username, avatar, onAvatarChange, onUsernameChange }) {
  return (
    <>
      <div className="signup-form">
        <label htmlFor="profile-username">Username</label>
        <input id="profile-username" autoComplete="username" required minLength={3} maxLength={18}
          value={username} onChange={event => onUsernameChange(event.target.value)} />
      </div>
      <AvatarPicker username={username} avatar={avatar} onChange={onAvatarChange} />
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
      <DyslexiaSwitch enabled={preferences.dyslexia} onChange={enabled => onChange('dyslexia', enabled)} />
      <p>These preferences are saved in this browser.</p>
    </div>
  );
}

function DyslexiaSwitch({ enabled, onChange }) {
  return (
    <label className="preference-option">
      <span>Dyslexia mode</span>
      <input className="visually-hidden" type="checkbox" role="switch" checked={enabled}
        onChange={event => onChange(event.target.checked)} />
      <span className="preference-switch" aria-hidden="true" />
    </label>
  );
}

const onboardingSteps = ['What’s your birthdate?', 'Choose your avatar', 'Set your reading font'];

function OnboardingPage() {
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [birthdate, setBirthdate] = useState('');
  const [avatar, setAvatar] = useState('');
  const [dyslexia, setDyslexia] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const heading = useRef(null);
  const today = new Date();
  const latestBirthdate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  useEffect(() => {
    if (ready) heading.current.focus();
  }, [ready, step]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', { signal: controller.signal })
      .then(response => {
        if (response.status === 401) return null;
        if (!response.ok) throw new Error('Session unavailable');
        return response.json();
      })
      .then(session => {
        if (session?.role !== 'STUDENT') window.location.replace('/auth?mode=login');
        else if (session.onboardingStage !== 'setup') window.location.replace('/student');
        else setReady(true);
      })
      .catch(error => {
        if (error.name !== 'AbortError') setMessage('Could not load setup. Refresh the page to try again.');
      });
    return () => controller.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    if (step < onboardingSteps.length - 1) {
      setStep(step + 1);
      return;
    }
    setPending(true);
    try {
      const response = await fetch('/api/auth/student-onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ birthdate, avatar, dyslexia }),
      });
      if (response.ok) {
        window.location.replace('/student');
        return;
      }
      if (response.status === 401 || response.status === 403) {
        window.location.replace('/auth?mode=login');
        return;
      }
      const result = await response.json().catch(() => null);
      setMessage(result?.message || 'Could not save setup. Try again.');
    } catch {
      setMessage('Could not reach FocusLearn. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-page onboarding-page" data-reading-font={dyslexia ? 'dyslexia' : undefined}>
      <section className="auth-panel" aria-labelledby="onboarding-heading">
        <p className="brand">FocusLearn<span>.</span></p>
        {ready && (
          <progress className="onboarding-progress" aria-label="Onboarding progress"
            aria-valuetext={`Step ${step + 1} of ${onboardingSteps.length}`}
            value={step + 1} max={onboardingSteps.length} />
        )}
        <h1 id="onboarding-heading" tabIndex={-1} ref={heading}
          aria-label={ready ? `Step ${step + 1} of ${onboardingSteps.length}. ${onboardingSteps[step]}` : undefined}>
          {ready ? onboardingSteps[step] : 'Set up your profile'}
        </h1>
        {ready && (
          <form onSubmit={submit}>
            <fieldset className="onboarding-fields" disabled={pending}>
              {step === 0 && (
                <div className="signup-form">
                  <label htmlFor="onboarding-birthdate">Birthdate (required)</label>
                  <input id="onboarding-birthdate" name="birthdate" type="date" autoComplete="bday"
                    min="0001-01-01" max={latestBirthdate} required value={birthdate}
                    onChange={event => setBirthdate(event.target.value)} />
                </div>
              )}
              {step === 1 && <AvatarPicker avatar={avatar} onChange={setAvatar} />}
              {step === 2 && (
                <>
                  <DyslexiaSwitch enabled={dyslexia} onChange={setDyslexia} />
                  <p>Try the OpenDyslexic font here. You can change it later in Settings.</p>
                </>
              )}
              <div className="onboarding-actions">
                {step > 0 && <button className="button outline" type="button" onClick={() => {
                  setMessage('');
                  setStep(step - 1);
                }}>Back</button>}
                <button className="button">
                  {pending ? 'Saving…' : step === onboardingSteps.length - 1 ? 'Go to dashboard' : 'Continue'}
                </button>
              </div>
            </fieldset>
          </form>
        )}
        <p role="status">{message || (!ready ? 'Loading your setup…' : '')}</p>
      </section>
    </main>
  );
}

const tourSteps = [
  { page: '', title: 'Your dashboard', description: 'See your study streak and pick up where you left off.' },
  { page: 'course', title: 'Courses', description: 'Browse short lessons and turn on Focus Mode inside a lesson.' },
  { page: 'flashcards', title: 'Flashcards', description: 'Review key ideas from the lessons you complete.' },
  { page: 'quiz', title: 'Quiz', description: 'Check what you remember with questions from your lessons.' },
  { page: 'daily-word', title: 'Daily Word', description: 'Use the clues to guess the daily word.' },
];

const focusPages = ['course', 'flashcards', 'quiz'];

function formatTimer(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
}

function useClock(running, deadline) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = window.setInterval(() => {
      const tick = Date.now();
      setNow(tick);
      if (deadline && tick >= deadline) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, deadline]);
  return now;
}

function FocusTimer({ startedAt }) {
  const now = useClock(true);
  return <p className="focus-timer">Focused for {formatTimer(Math.max(0, Math.floor((now - startedAt) / 1000)))}</p>;
}

function BreakCountdown({ deadline, onOpen, onExpire }) {
  const now = useClock(true, deadline);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    if (seconds === 0) onExpire();
  }, [seconds, onExpire]);

  return (
    <button className="button outline break-countdown" type="button" onClick={onOpen}>
      Break <span role="timer">{formatTimer(seconds)}</span>
    </button>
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
  const [courses, setCourses] = useState([]);
  const [catalogError, setCatalogError] = useState(false);
  const [courseProgress, setCourseProgress] = useState({});
  const [initialCourseId, setInitialCourseId] = useState(null);
  const [courseLaunch, setCourseLaunch] = useState(0);
  const [focusStartedAt, setFocusStartedAt] = useState(null);
  const [longestFocus, setLongestFocus] = useState(0);
  const focusMode = focusStartedAt !== null;
  const [breakSession, setBreakSession] = useState(null);
  const startBreakDialog = useRef(null);
  const breakDialog = useRef(null);
  const stopBreakDialog = useRef(null);
  const [completion, setCompletion] = useState(null);
  const completionSequence = useRef(0);
  const [tourStep, setTourStep] = useState(null);
  const [savingTour, setSavingTour] = useState(false);
  const [tourMessage, setTourMessage] = useState('');
  const tourDialog = useRef(null);
  const tourHeading = useRef(null);
  const tourSpotlight = useRef(null);
  const tourPage = tourStep === null ? null : tourSteps[tourStep].page;

  useEffect(() => {
    if (tourStep === null) return;
    const dialog = tourDialog.current;
    if (!dialog.open) dialog.showModal();
    const layout = dialog.closest('.student-layout');
    const target = layout.querySelector('[data-tour-highlight]');
    target?.scrollIntoView({ block: 'nearest' });
    tourHeading.current.focus({ preventScroll: true });
    if (!target) return;

    const spotlight = tourSpotlight.current;
    function updateSpotlight() {
      const bounds = target.getBoundingClientRect();
      const padding = 8;
      const left = Math.max(0, bounds.left - padding);
      const top = Math.max(0, bounds.top - padding);
      const right = Math.min(document.documentElement.clientWidth, bounds.right + padding);
      const bottom = Math.min(document.documentElement.clientHeight, bounds.bottom + padding);
      if (right <= left || bottom <= top) {
        spotlight.textContent = '';
        return;
      }
      spotlight.textContent = `.student-tour::backdrop {
        clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0,
          ${left}px ${top}px, ${right}px ${top}px, ${right}px ${bottom}px,
          ${left}px ${bottom}px, ${left}px ${top}px, 0 0);
      }`;
    }

    updateSpotlight();
    const observer = new ResizeObserver(updateSpotlight);
    observer.observe(layout);
    observer.observe(target);
    window.addEventListener('resize', updateSpotlight);
    window.addEventListener('scroll', updateSpotlight, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSpotlight);
      window.removeEventListener('scroll', updateSpotlight, true);
      spotlight.textContent = '';
    };
  }, [tourStep]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/student-dashboard', { signal: controller.signal })
      .then(response => {
        if (response.status === 409) {
          window.location.replace('/onboarding');
          return null;
        }
        if (response.status === 401 || response.status === 403) {
          window.location.replace('/auth?mode=login');
          return null;
        }
        if (!response.ok) throw new Error('Dashboard unavailable');
        return response.json();
      })
      .then(data => {
        if (!data) return;
        const { catalog, ...overview } = data;
        const studentCourses = catalogCourses(catalog ?? []);
        setCourses(studentCourses);
        setDashboard(overview);
        setAvatar(data.avatar ?? '');
        setPreferences({ ...defaultPreferences, dyslexia: data.dyslexia === true });
        let restoredBreak = null;
        try {
          const saved = window.localStorage.getItem(`focuslearn.avatar.${data.accountId}`);
          if (saved === '' || avatarNames.includes(saved)) setAvatar(saved);
          const stored = JSON.parse(window.localStorage.getItem(`focuslearn.preferences.${data.accountId}`));
          if (stored) setPreferences({ dark: stored.dark === true, dyslexia: stored.dyslexia === true });
          const progress = JSON.parse(window.localStorage.getItem(courseProgressKey(data.accountId)));
          setCourseProgress(restoreCourseProgress(progress, studentCourses));
          const savedFocus = Number(window.localStorage.getItem(`focuslearn.longest-focus.${data.accountId}`));
          if (Number.isSafeInteger(savedFocus) && savedFocus > 0) setLongestFocus(savedFocus);
          const savedBreak = JSON.parse(window.localStorage.getItem(`focuslearn.break.${data.accountId}`));
          restoredBreak = restoreBreak(savedBreak, studentCourses);
          setBreakSession(restoredBreak);
        } catch {
          setMessage('Could not load your saved settings in this browser.');
        }
        if (data.tourPending && !restoredBreak) setTourStep(0);
      })
      .catch(error => {
        if (error.name !== 'AbortError') setMessage('Could not load your dashboard. Refresh the page to try again.');
      });
    return () => controller.abort();
  }, []);

  const accountId = dashboard?.accountId;
  useEffect(() => {
    if (!accountId || accountPanel !== 'course') return;
    let request;
    async function refreshCatalog() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      try {
        const response = await fetch('/api/auth/student-catalog', { signal: controller.signal, cache: 'no-store' });
        if (response.status === 401 || response.status === 403) {
          window.location.replace('/auth?mode=login');
          return;
        }
        if (!response.ok) throw new Error('Catalog unavailable');
        const catalog = await response.json();
        if (controller.signal.aborted) return;
        setCourses(catalogCourses(catalog));
        setCatalogError(false);
      } catch {
        if (!controller.signal.aborted) setCatalogError(true);
      }
    }
    refreshCatalog();
    window.addEventListener('focus', refreshCatalog);
    return () => {
      request?.abort();
      window.removeEventListener('focus', refreshCatalog);
    };
  }, [accountId, accountPanel, courseLaunch]);

  async function saveSettings(event) {
    event.preventDefault();
    const username = draft.username.trim();
    if (username.length < 3 || username.length > 18) {
      setSettingsTab('Profile');
      setSettingsMessage('Enter a username of 3 to 18 characters.');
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

  const recentCourse = courseForLesson(courses, courseProgress.recent);
  const course = recentCourse ? {
    title: recentCourse.title,
    completedPages: recentCourse.lessons.filter(lesson => courseProgress.completed?.includes(lesson.id)).length,
    totalPages: recentCourse.lessons.length,
  } : dashboard?.recentCourse;
  const nextIncomplete = recentCourse?.lessons.find(lesson => !courseProgress.completed?.includes(lesson.id));
  const nextLesson = nextIncomplete ?? (recentCourse && resumeLesson(recentCourse, courseProgress));
  const nextText = nextLesson ? [...(nextLesson.starter?.content ?? []), ...nextLesson.pages.map(page => page.bodyText)]
    .join(' ').trim() : '';
  const nextMinutes = nextText ? Math.max(1, Math.ceil(nextText.split(/\s+/).length / 200)) : null;
  const breakKey = dashboard ? `focuslearn.break.${dashboard.accountId}` : null;
  const focusKey = dashboard ? `focuslearn.longest-focus.${dashboard.accountId}` : null;
  const saveFocusSession = React.useCallback(() => {
    if (focusStartedAt === null || !focusKey) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - focusStartedAt) / 1000));
    let longest = elapsed;
    try {
      const saved = Number(window.localStorage.getItem(focusKey));
      if (Number.isSafeInteger(saved) && saved > longest) longest = saved;
      if (longest > 0 && longest !== saved) window.localStorage.setItem(focusKey, String(longest));
    } catch {
      // Keep the record for this visit if browser storage is unavailable.
    }
    setLongestFocus(current => Math.max(current, longest));
  }, [focusKey, focusStartedAt]);

  useEffect(() => {
    if (!focusMode) return;
    window.addEventListener('pagehide', saveFocusSession);
    return () => window.removeEventListener('pagehide', saveFocusSession);
  }, [focusMode, saveFocusSession]);
  const clearSavedBreak = React.useCallback(() => {
    try {
      window.localStorage.removeItem(breakKey);
    } catch {
      setMessage('Could not clear the saved break in this browser.');
    }
  }, [breakKey]);

  function openStudyPage(page, courseId = null, lessonId = null) {
    if (!focusPages.includes(page)) endFocus();
    if (page === 'course') {
      if (lessonId !== null) updateCourseProgress(recordLesson(courseProgress, courseId, lessonId));
      setCourseLaunch(current => current + 1);
    }
    completionSequence.current += 1;
    setCompletion(null);
    setInitialCourseId(courseId);
    setAccountPanel(page);
    document.getElementById('student-main').focus();
  }

  function endFocus() {
    saveFocusSession();
    setFocusStartedAt(null);
  }

  function toggleFocus() {
    if (focusMode) endFocus();
    else setFocusStartedAt(Date.now());
  }

  function takeBreak(lessonId) {
    if (breakSession?.endAt) {
      stopBreakDialog.current.showModal();
      return;
    }
    setBreakSession({ lessonId, endAt: null });
    startBreakDialog.current.showModal();
  }

  function returnFromBreak(expired = false) {
    if (stopBreakDialog.current.open) stopBreakDialog.current.close();
    clearSavedBreak();
    setBreakSession(null);
    const savedCourse = courseForLesson(courses, breakSession.lessonId);
    openStudyPage('course', savedCourse?.id ?? null, savedCourse ? breakSession.lessonId : null);
    if (expired) breakDialog.current.showModal();
  }

  function startBreak(minutes) {
    const next = { ...breakSession, endAt: Date.now() + minutes * 60_000 };
    updateCourseProgress(courseProgress);
    setBreakSession(next);
    endFocus();
    startBreakDialog.current.close();
    try {
      window.localStorage.setItem(breakKey, JSON.stringify(next));
    } catch {
      setMessage('The timer is running, but this browser could not save your break.');
    }
  }

  async function completeLesson(courseId, courseComplete, lessonId) {
    const sequence = ++completionSequence.current;
    const lesson = { courseId, courseComplete, lessonId };
    setCompletion({ ...lesson, message: 'Lesson complete!' });
    try {
      const response = await fetch('/api/auth/student-activity', { method: 'POST' });
      if (!response.ok) throw new Error('Could not update streak');
      const { currentStreak, longestStreak } = await response.json();
      setDashboard(current => ({ ...current, currentStreak, longestStreak }));
      if (sequence === completionSequence.current) setCompletion({
        ...lesson, message: `Lesson complete! Streak: ${currentStreak} ${currentStreak === 1 ? 'day' : 'days'}.`,
      });
    } catch {
      if (sequence === completionSequence.current) setCompletion({
        ...lesson, message: 'Lesson complete! Could not update your streak.',
      });
    }
  }

  async function finishTour() {
    setSavingTour(true);
    setTourMessage('');
    try {
      if (dashboard.tourPending) {
        const response = await fetch('/api/auth/student-tour', { method: 'POST' });
        if (response.status === 401 || response.status === 403) {
          window.location.replace('/auth?mode=login');
          return;
        }
        if (!response.ok) throw new Error('Could not save tour status');
        setDashboard(current => ({ ...current, tourPending: false }));
      }
      tourDialog.current.close();
      setTourStep(null);
      openStudyPage('');
    } catch {
      setTourMessage('Could not save your tour status. Try again.');
    } finally {
      setSavingTour(false);
    }
  }

  return (
    <div className="student-layout" data-theme={preferences.dark ? 'dark' : undefined}
      data-reading-font={preferences.dyslexia ? 'dyslexia' : undefined}
      data-focus-mode={focusMode ? 'on' : undefined}>
      <a className="skip" href="#student-main">Skip to content</a>
      <header className="student-header">
        {!focusMode && <a className="brand" href="/">FocusLearn<span>.</span></a>}
        {dashboard && (
          <div className="student-header-actions">
          {breakSession?.endAt && (
            <BreakCountdown deadline={breakSession.endAt} onOpen={() => stopBreakDialog.current.showModal()}
              onExpire={() => returnFromBreak(true)} />
          )}
          {!focusMode && (
            <button className="button outline daily-word-button" type="button"
              data-tour-highlight={tourPage === 'daily-word' ? '' : undefined}
              aria-current={accountPanel === 'daily-word' ? 'page' : undefined}
              onClick={() => openStudyPage('daily-word')}>
              <Puzzle size={19} aria-hidden="true" /> Daily Word
            </button>
          )}
          {focusPages.includes(accountPanel) && (
            <div className="focus-controls">
              <button className={`button focus-toggle${focusMode ? ' outline' : ''}`} type="button" onClick={toggleFocus}>
                <Focus size={20} aria-hidden="true" />
                {focusMode ? 'Exit Focus Mode' : 'Enter Focus Mode'}
              </button>
              {focusMode && <FocusTimer startedAt={focusStartedAt} />}
            </div>
          )}
          {!focusMode && <>
          <button className="button outline student-tour-button" type="button" aria-label="Open quick tour"
            aria-haspopup="dialog" title="Quick tour" onClick={() => {
              setTourMessage('');
              openStudyPage('');
              setTourStep(0);
            }}>
            <CircleHelp size={22} aria-hidden="true" />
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
          </>}
          </div>
        )}
      </header>
      <aside className="student-sidebar" hidden={focusMode}>
        <nav aria-label="Study tools">
          <button type="button" aria-current={accountPanel ? undefined : 'page'}
            data-tour-highlight={tourPage === '' ? '' : undefined}
            onClick={() => openStudyPage('')}><LayoutDashboard size={19} aria-hidden="true" />Dashboard</button>
          {Object.entries(studyPages).map(([page, { label, icon: Icon }]) => (
            <button key={page} type="button" data-study-page={page} aria-current={accountPanel === page ? 'page' : undefined}
              data-tour-highlight={tourPage === page ? '' : undefined}
              onClick={() => openStudyPage(page)}><Icon size={19} aria-hidden="true" />{label}</button>
          ))}
        </nav>
      </aside>
      <main id="student-main" className="student-main" tabIndex={-1}>
        {(!focusMode || accountPanel !== 'course') && <h1>{accountPanel === 'daily-word' ? 'Daily Word'
          : studyPages[accountPanel]?.label ?? (dashboard ? `Welcome, ${dashboard.username}` : 'Student dashboard')}</h1>}
        <p role="status">{message || (!dashboard ? 'Loading your dashboard…' : '')}</p>
        {tourStep !== null && (
          <dialog className="student-card student-tour" ref={tourDialog}
            aria-labelledby="student-tour-title" aria-describedby="student-tour-description"
            onCancel={event => {
              event.preventDefault();
              if (!savingTour) finishTour();
            }}>
            <p>Quick tour · {tourStep + 1} of {tourSteps.length}</p>
            <style ref={tourSpotlight} />
            <h2 id="student-tour-title" ref={tourHeading} tabIndex={-1}>{tourSteps[tourStep].title}</h2>
            <p id="student-tour-description">{tourSteps[tourStep].description}</p>
            <div className="tour-actions">
              <button className="button outline" type="button" disabled={savingTour} onClick={finishTour}>Skip tour</button>
              <button className="button" type="button" disabled={savingTour} onClick={() => {
                if (tourStep === tourSteps.length - 1) {
                  finishTour();
                } else {
                  const next = tourStep + 1;
                  setTourStep(next);
                  openStudyPage(tourSteps[next].page);
                }
              }}>{tourStep === tourSteps.length - 1 ? 'Finish tour' : 'Next'}</button>
            </div>
            {tourMessage && <p role="alert">{tourMessage}</p>}
          </dialog>
        )}
        <span className="visually-hidden" role="status">{breakSession?.endAt ? 'Your break timer is running.' : ''}</span>
        <dialog className="student-card study-break-dialog" ref={startBreakDialog}
          aria-labelledby="start-break-title" aria-describedby="start-break-description">
          <h2 id="start-break-title">Take a break</h2>
          <p id="start-break-description">How much time would you like?</p>
          <form className="review-controls" method="dialog">
            {[5, 10].map(minutes => (
              <button className="button" type="button" key={minutes} onClick={() => startBreak(minutes)}>
                {minutes} minutes
              </button>
            ))}
            <button className="button outline" type="submit">Cancel</button>
          </form>
        </dialog>
        <dialog className="student-card study-break-dialog" ref={stopBreakDialog}
          aria-labelledby="stop-break-title" aria-describedby="stop-break-description">
          <h2 id="stop-break-title">Stop your break?</h2>
          <p id="stop-break-description">You can return to your saved lesson now or let the timer finish.</p>
          <form className="review-controls" method="dialog">
            <button className="button outline" type="submit">Keep taking a break</button>
            <button className="button" type="button" onClick={() => returnFromBreak()}>Stop and continue</button>
          </form>
        </dialog>
        <dialog className="student-card study-break-dialog" ref={breakDialog}
          aria-labelledby="break-finished-title" aria-describedby="break-finished-description">
          <h2 id="break-finished-title">Break’s over</h2>
          <p id="break-finished-description">You can return to studying.</p>
          <form method="dialog">
            <button className="button" type="submit">Continue lesson</button>
          </form>
        </dialog>
        {dashboard && accountPanel === 'course' && (
          <>
            {catalogError && <p role="status">Could not refresh courses. Refresh the page to try again.</p>}
            <StarterCourse key={`${initialCourseId ?? 'catalog'}-${courseLaunch}`} initialCourseId={initialCourseId}
              courses={courses} progress={courseProgress} onProgressChange={updateCourseProgress}
              focusMode={focusMode} onTakeBreak={takeBreak} onLessonComplete={completeLesson}
              completion={completion} onOpenReview={openStudyPage} />
          </>
        )}
        {dashboard && (accountPanel === 'flashcards' || accountPanel === 'quiz') && (
          <StudyReview key={accountPanel} courses={courses} progress={courseProgress} mode={accountPanel}
            initialCourseId={initialCourseId}
            onOpenCourses={() => openStudyPage('course')}
            onOpenLesson={(courseId, lessonId) => openStudyPage('course', courseId, lessonId)} />
        )}
        {dashboard && accountPanel === 'daily-word' && (
          <DailyWord accountId={dashboard.accountId} courses={courses} progress={courseProgress}
            onOpenCourses={() => openStudyPage('course')} />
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
                <p>Complete a lesson on consecutive days to build a streak. Course progress appears here after you open a lesson.</p>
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
              ) : <p>Complete a lesson on consecutive days to build a streak.</p>}
              <dl className="streak-record">
                <dt>Longest focus session</dt>
                <dd>{longestFocus > 0 ? formatTimer(longestFocus) : 'No sessions yet'}</dd>
              </dl>
            </section>
            <section className="student-card keep-learning-card">
              <h2 className="dashboard-card-title"><span className="dashboard-card-icon"><BookOpen size={23} aria-hidden="true" /></span>Keep learning</h2>
              {course ? (
                <>
                  <h3>{course.title}</h3>
                  {nextLesson && <p><strong>{nextIncomplete ? 'Next up' : 'Review'}</strong> · {nextLesson.title}
                    {nextMinutes && <> · About {nextMinutes} min</>}
                  </p>}
                  <label htmlFor="course-progress">Course progress</label>
                  <progress id="course-progress" value={course.completedPages} max={course.totalPages} />
                  <p>{course.completedPages} of {course.totalPages} {recentCourse ? 'lessons' : 'pages'} complete</p>
                </>
              ) : <p>Your most recent course will appear here after you open a lesson.</p>}
              <button className="keep-learning-link" type="button"
                onClick={() => openStudyPage('course', recentCourse?.id ?? null, nextLesson?.id ?? null)}>
                {nextLesson ? nextIncomplete ? 'Start next lesson' : 'Review course'
                  : 'Browse courses'} <ArrowRight size={18} aria-hidden="true" />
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
            <article><h3>Readable pages</h3><p>Switch to dark mode or a dyslexia-friendly font.</p></article>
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
if (pagePath === '/onboarding') document.title = 'Set up your profile | FocusLearn';
if (pagePath === '/admin') document.title = 'Course catalog | FocusLearn';
createRoot(document.getElementById('root')).render(
  pagePath === '/auth' ? <AuthPage /> : pagePath === '/student' ? <StudentDashboard />
    : pagePath === '/onboarding' ? <OnboardingPage /> : pagePath === '/admin' ? <AdminDashboard /> : <App />,
);
