import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';

const loginPath = '/auth?mode=login';

async function catalogRequest(path, options) {
  const response = await fetch(`/api/admin/${path}`, options);
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (response.status === 401 || (response.status === 403 && !result)) {
    window.location.replace(loginPath);
    throw new Error('Log in with an admin account to manage the catalog.');
  }
  if (!response.ok || result === null) {
    throw new Error(result?.detail || result?.message || 'FocusLearn could not complete the request. Try again.');
  }
  return result;
}

function CatalogDialog({ action, courses, courseId, onSubmit, onClose }) {
  const dialog = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const { resource, mode, record } = action;
  const isCourse = resource === 'courses';
  const name = isCourse ? 'course' : 'module';
  const deleting = mode === 'delete';
  const title = `${{ create: 'Add', edit: 'Edit', delete: 'Delete' }[mode]} ${name}`;

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function close() {
    dialog.current.close();
    onClose();
  }

  async function submit(event) {
    event.preventDefault();
    let input;
    if (!deleting) {
      const values = new FormData(event.currentTarget);
      input = { title: values.get('title') };
      if (isCourse) input.description = values.get('description');
      else {
        input.courseId = values.get('courseId');
        const order = values.get('sequenceOrder');
        input.sequenceOrder = order === '' ? null : Number(order);
      }
    }
    setPending(true);
    setError('');
    try {
      await onSubmit(input);
      close();
    } catch (exception) {
      setError(exception.message);
      setPending(false);
    }
  }

  return (
    <dialog ref={dialog} className="student-card admin-dialog" aria-labelledby="catalog-dialog-title"
      aria-describedby={deleting ? 'catalog-delete-description' : undefined} onCancel={event => {
        event.preventDefault();
        if (!pending) close();
      }}>
      <h2 id="catalog-dialog-title">{title}</h2>
      <form onSubmit={submit}>
        {deleting ? (
          <p id="catalog-delete-description">
            <strong>{record.title || 'Untitled module'}</strong> will be permanently deleted along with its
            {isCourse ? ' modules, content pages, enrollments, and student progress.' : ' content pages and student progress.'}
          </p>
        ) : (
          <fieldset className="admin-fields" disabled={pending}>
            <label htmlFor="catalog-title">Title</label>
            <input id="catalog-title" name="title" required maxLength={255} defaultValue={record?.title ?? ''} />
            {isCourse ? (
              <>
                <label htmlFor="catalog-description">Description</label>
                <textarea id="catalog-description" name="description" maxLength={2000} rows={4}
                  defaultValue={record?.description ?? ''} />
              </>
            ) : (
              <>
                <label htmlFor="catalog-course">Course</label>
                <select id="catalog-course" name="courseId" required defaultValue={record?.courseId ?? courseId}>
                  {courses.map(course => <option value={course.id} key={course.id}>{course.title}</option>)}
                </select>
                <label htmlFor="catalog-order">Display order</label>
                <input id="catalog-order" name="sequenceOrder" type="number" min={0} max={2147483647} step={1}
                  aria-describedby="catalog-order-hint" defaultValue={record?.sequenceOrder ?? ''} />
                <p id="catalog-order-hint">Lower numbers appear first. Leave blank to place the module last.</p>
              </>
            )}
          </fieldset>
        )}
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-actions admin-dialog-actions">
          <button className="button outline" type="button" onClick={close} disabled={pending}>Cancel</button>
          <button className={`button${deleting ? ' admin-danger' : ''}`} disabled={pending}>
            {pending ? (deleting ? 'Deleting…' : 'Saving…') : (deleting ? title : 'Save')}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function AdminDashboard() {
  const [session, setSession] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [courseId, setCourseId] = useState(null);
  const [action, setAction] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    async function load() {
      setLoadError('');
      try {
        const response = await fetch('/api/auth/session', options);
        if (response.status === 401) {
          window.location.replace(loginPath);
          return;
        }
        if (!response.ok) throw new Error('Could not check your session.');
        const user = await response.json();
        if (user.role !== 'ADMIN') {
          window.location.replace(user.role === 'STUDENT' && user.onboardingStage !== 'setup' ? '/student' : loginPath);
          return;
        }
        setSession(user);
        const [courses, modules] = await Promise.all([
          catalogRequest('courses', options), catalogRequest('modules', options),
        ]);
        setCatalog({ courses, modules });
      } catch (exception) {
        if (!controller.signal.aborted) setLoadError(exception.message);
      }
    }
    load();
    return () => controller.abort();
  }, [attempt]);

  const courses = catalog ? [...catalog.courses].sort((a, b) => a.title.localeCompare(b.title)) : [];
  const selected = courses.find(course => course.id === courseId) ?? courses[0];
  const modules = selected ? catalog.modules.filter(module => module.courseId === selected.id)
    .sort((a, b) => (a.sequenceOrder ?? Infinity) - (b.sequenceOrder ?? Infinity)
      || a.id.localeCompare(b.id, undefined, { numeric: true })) : [];

  function openDialog(resource, mode, record) {
    setAnnouncement('');
    setAction({ resource, mode, record });
  }

  async function save(input) {
    const { resource, mode, record } = action;
    const deleting = mode === 'delete';
    const isCourse = resource === 'courses';
    const path = record ? `${resource}/${record.id}` : resource;
    const options = { method: deleting ? 'DELETE' : record ? 'PUT' : 'POST' };
    if (!deleting) {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(input);
    }
    const saved = await catalogRequest(path, options);
    setCatalog(current => {
      const entries = current[resource].filter(item => item.id !== (record?.id ?? saved?.id));
      const updated = { ...current, [resource]: deleting ? entries : [...entries, saved] };
      if (deleting && isCourse) updated.modules = current.modules.filter(module => module.courseId !== record.id);
      return updated;
    });
    if (!deleting) setCourseId(isCourse ? saved.id : saved.courseId);
    const name = isCourse ? 'Course' : 'Module';
    setAnnouncement(`${name} ${{ create: 'created', edit: 'updated', delete: 'deleted' }[mode]}.`);
  }

  async function logout() {
    setLoggingOut(true);
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error('Logout failed.');
      window.location.replace(loginPath);
    } catch {
      setAnnouncement('Could not log out. Try again.');
      setLoggingOut(false);
    }
  }

  return (
    <div className="admin-page">
      <a className="skip" href="#admin-main">Skip to catalog</a>
      <header className="student-header">
        <a className="brand" href="/admin">FocusLearn<span>.</span></a>
        {session && <div className="admin-actions"><span>{session.username}</span>
          <button className="button outline" type="button" onClick={logout} disabled={loggingOut}>Log out</button>
        </div>}
      </header>
      <main className="wrap admin-main" id="admin-main" tabIndex={-1}>
        <div className="admin-heading">
          <h1>Course catalog</h1>
          {catalog && <button className="button" type="button" onClick={() => openDialog('courses', 'create')}>
            <Plus size={18} aria-hidden="true" /> Add course
          </button>}
        </div>
        <p className="admin-status" role="status">{announcement || (!catalog && !loadError ? 'Loading catalog…' : '')}</p>
        {loadError && <div className="student-card admin-panel">
          <p className="admin-error" role="alert">{loadError}</p>
          <button className="button outline" type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button>
        </div>}
        {catalog && (
          <div className="admin-catalog">
            <section className="student-card admin-panel" aria-labelledby="catalog-courses">
              <h2 id="catalog-courses">Courses</h2>
              {courses.length === 0 ? <p>No courses yet.</p> : (
                <ul className="admin-course-list">
                  {courses.map(course => <li key={course.id}>
                    <button type="button" aria-current={course.id === selected?.id ? 'true' : undefined}
                      onClick={() => setCourseId(course.id)}>
                      <BookOpen size={18} aria-hidden="true" /> {course.title}
                    </button>
                  </li>)}
                </ul>
              )}
            </section>
            {selected && (
              <section className="student-card admin-panel" aria-labelledby="catalog-selected-course">
                <div className="admin-section-heading">
                  <h2 id="catalog-selected-course">{selected.title}</h2>
                  <div className="admin-actions">
                    <button className="button outline" type="button" onClick={() => openDialog('courses', 'edit', selected)}>Edit course</button>
                    <button className="button outline admin-danger" type="button"
                      onClick={() => openDialog('courses', 'delete', selected)}>Delete course</button>
                  </div>
                </div>
                {selected.description && <p className="admin-description">{selected.description}</p>}
                <div className="admin-section-heading admin-module-heading">
                  <h3>Modules</h3>
                  <button className="button outline" type="button" onClick={() => openDialog('modules', 'create')}>
                    <Plus size={18} aria-hidden="true" /> Add module
                  </button>
                </div>
                {modules.length === 0 ? <p>No modules in this course.</p> : (
                  <ul className="admin-module-list">
                    {modules.map(module => (
                      <li className="admin-module" key={module.id}>
                        <div>
                          <h4>{module.title || 'Untitled module'}</h4>
                          <p>{module.sequenceOrder == null ? 'No display order' : `Order ${module.sequenceOrder}`}</p>
                        </div>
                        <div className="admin-actions">
                          <button className="button outline" type="button" aria-label={`Edit ${module.title || 'untitled module'}`}
                            onClick={() => openDialog('modules', 'edit', module)}>Edit</button>
                          <button className="button outline admin-danger" type="button" aria-label={`Delete ${module.title || 'untitled module'}`}
                            onClick={() => openDialog('modules', 'delete', module)}>Delete</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        )}
      </main>
      {action && <CatalogDialog action={action} courses={courses} courseId={selected?.id}
        onSubmit={save} onClose={() => setAction(null)} />}
    </div>
  );
}
