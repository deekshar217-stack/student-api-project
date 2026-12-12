import React, { useEffect, useState } from 'react';

const API = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');
const emptyForm = { name: '', rollNumber: '', email: '', subject: '', score: '' };

async function request(path, options = {}, token = '') {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || `Request failed (${response.status})`);
  return body;
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('studentToken') || '');
  const [refreshToken, setRefreshToken] = useState(localStorage.getItem('studentRefresh') || '');
  const [authMode, setAuthMode] = useState('login');
  const [credentials, setCredentials] = useState({ name: '', email: '', password: '' });
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function saveSession(data) {
    setToken(data.accessToken);
    setRefreshToken(data.refreshToken || refreshToken);
    localStorage.setItem('studentToken', data.accessToken);
    if (data.refreshToken) localStorage.setItem('studentRefresh', data.refreshToken);
  }

  function logout() {
    setToken(''); setRefreshToken('');
    localStorage.removeItem('studentToken'); localStorage.removeItem('studentRefresh');
    setStudents([]); setMessage('Logged out.');
  }

  async function loadStudents() {
    if (!token) return;
    try {
      const query = new URLSearchParams({ page, limit: 8, search, ...(sort ? { sort } : {}) });
      const result = await request(`/api/students?${query}`, {}, token);
      setStudents(result.data); setTotalPages(Math.max(result.totalPages, 1));
    } catch (error) {
      if (error.message.toLowerCase().includes('token') && refreshToken) {
        try {
          const refreshed = await request('/api/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) });
          const next = { accessToken: refreshed.accessToken, refreshToken };
          saveSession(next);
        } catch { logout(); setMessage('Session expired. Please log in again.'); }
      } else setMessage(error.message);
    }
  }

  useEffect(() => { loadStudents(); }, [token, page, search, sort]);

  async function authenticate(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const path = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const data = await request(path, { method: 'POST', body: JSON.stringify(credentials) });
      saveSession(data); setMessage(authMode === 'register' ? 'Account created successfully.' : 'Login successful.');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  async function submitContact(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const payload = {
        name: form.name, rollNumber: form.rollNumber || undefined,
        email: form.email || undefined,
        marks: form.subject && form.score !== '' ? [{ subject: form.subject, score: Number(form.score) }] : []
      };
      await request('/api/students', { method: 'POST', body: JSON.stringify(payload) });
      setForm(emptyForm); setMessage('Student record submitted successfully.');
      if (token) loadStudents();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  function beginEdit(student) {
    setEditing(student._id);
    setForm({
      name: student.name || '', rollNumber: student.rollNumber || '', email: student.email || '',
      subject: student.marks?.[0]?.subject || '', score: student.marks?.[0]?.score ?? ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveEdit(event) {
    event.preventDefault(); setBusy(true);
    try {
      const payload = {
        name: form.name, rollNumber: form.rollNumber || undefined, email: form.email || undefined,
        marks: form.subject && form.score !== '' ? [{ subject: form.subject, score: Number(form.score) }] : []
      };
      await request(`/api/students/${editing}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
      setEditing(null); setForm(emptyForm); setMessage('Student updated.'); loadStudents();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  async function deleteStudent(id) {
    if (!window.confirm('Delete this student record?')) return;
    try { await request(`/api/students/${id}`, { method: 'DELETE' }, token); setMessage('Student deleted.'); loadStudents(); }
    catch (error) { setMessage(error.message); }
  }

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">S</span><div><strong>Student API</strong><small>Student record management</small></div></div>
      {token ? <button className="outline-btn" onClick={logout}>Logout</button> : <span className="api-status">REST API · MongoDB</span>}
    </header>

    <main>
      <section className="hero">
        <div><p className="eyebrow">STUDENT MANAGEMENT SYSTEM</p><h1>One place for every<br/><em>student record.</em></h1>
          <p className="hero-copy">Create and manage student records through a secure REST API.</p></div>
        <div className="hero-card"><span className="hero-icon">✦</span><p>API STATUS</p><strong>Connected interface</strong><small>Express · MongoDB · JWT</small></div>
      </section>

      {message && <div className="notice" role="status">{message}<button onClick={() => setMessage('')}>×</button></div>}

      {!token ? <section className="auth-panel panel">
        <div className="section-heading"><div><p className="eyebrow">ACCOUNT ACCESS</p><h2>{authMode === 'login' ? 'Welcome back' : 'Create your account'}</h2></div></div>
        <form onSubmit={authenticate} className="form-grid">
          {authMode === 'register' && <label>Full name<input required value={credentials.name} onChange={e => setCredentials({...credentials, name:e.target.value})} placeholder="Your name"/></label>}
          <label>Email address<input type="email" required value={credentials.email} onChange={e => setCredentials({...credentials, email:e.target.value})} placeholder="you@example.com"/></label>
          <label>Password<input type="password" minLength="6" required value={credentials.password} onChange={e => setCredentials({...credentials, password:e.target.value})} placeholder="At least 6 characters"/></label>
          <button className="primary-btn full" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Login' : 'Register'}</button>
        </form>
        <p className="switch-auth">{authMode === 'login' ? 'New here?' : 'Already registered?'} <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'Create an account' : 'Login instead'}</button></p>
      </section> : <section className="panel">
        <div className="section-heading"><div><p className="eyebrow">YOUR DATABASE</p><h2>Student records</h2></div><span className="count-pill">{students.length} shown</span></div>
        <div className="toolbar">
          <input className="search" value={search} onChange={e => {setSearch(e.target.value);setPage(1);}} placeholder="Search by student name…"/>
          <select value={sort} onChange={e => setSort(e.target.value)}><option value="">Newest first</option><option value="marks">Sort by marks</option></select>
        </div>
        <div className="table-wrap"><table><thead><tr><th>STUDENT</th><th>ROLL NUMBER</th><th>EMAIL</th><th>MARKS</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
          <tbody>{students.length ? students.map(s => <tr key={s._id}><td><strong>{s.name}</strong></td><td>{s.rollNumber || '—'}</td><td>{s.email || '—'}</td><td>{s.marks?.length ? s.marks.map(m => `${m.subject}: ${m.score}`).join(', ') : '—'}</td><td><span className={s.isActive ? 'active-tag' : 'inactive-tag'}>{s.isActive ? 'Active' : 'Inactive'}</span></td><td><div className="actions"><button onClick={() => beginEdit(s)}>Edit</button><button className="delete" onClick={() => deleteStudent(s._id)}>Delete</button></div></td></tr>) : <tr><td colSpan="6" className="empty">No student records found.</td></tr>}</tbody>
        </table></div>
        <div className="pagination"><button disabled={page <= 1} onClick={() => setPage(p => p-1)}>Previous</button><span>Page {page} of {totalPages}</span><button disabled={page >= totalPages} onClick={() => setPage(p => p+1)}>Next</button></div>
      </section>}

      <section className="panel contact-panel">
        <div className="section-heading"><div><p className="eyebrow">{editing ? 'UPDATE RECORD' : 'NEW RECORD'}</p><h2>{editing ? 'Edit student' : 'Student contact form'}</h2><p className="muted">{editing ? 'Update the selected student details.' : 'Submit details to create a student record in MongoDB.'}</p></div></div>
        <form onSubmit={editing ? saveEdit : submitContact} className="form-grid">
          <label>Student name<input required value={form.name} onChange={e => setForm({...form,name:e.target.value})} placeholder="Enter full name"/></label>
          <label>Roll number<input value={form.rollNumber} onChange={e => setForm({...form,rollNumber:e.target.value})} placeholder="e.g. 1AT23IS001"/></label>
          <label>Email address<input type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} placeholder="student@example.com"/></label>
          <label>Subject<input value={form.subject} onChange={e => setForm({...form,subject:e.target.value})} placeholder="e.g. Mathematics"/></label>
          <label>Score (0–100)<input type="number" min="0" max="100" value={form.score} onChange={e => setForm({...form,score:e.target.value})} placeholder="e.g. 85"/></label>
          <div className="form-actions"><button className="primary-btn" disabled={busy}>{busy ? 'Submitting…' : editing ? 'Save changes' : 'Submit student'}</button>{editing && <button type="button" className="outline-btn" onClick={() => {setEditing(null);setForm(emptyForm);}}>Cancel</button>}</div>
        </form>
      </section>
    </main>
    <footer>Student API <span>·</span> Express REST API · MongoDB</footer>
  </div>;
}
