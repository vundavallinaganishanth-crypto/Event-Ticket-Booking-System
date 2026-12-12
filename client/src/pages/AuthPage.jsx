import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', adminCode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register({ ...form, adminCode: form.adminCode || undefined });
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:pt-10">
      <div>
        <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
          Your seat is waiting. Grab it before someone else does.
        </h1>
        <p className="mt-4 max-w-md text-ink/70">
          Browse upcoming concerts, conferences, matches and plays. Pick your tickets and manage every booking in one place.
        </p>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm" aria-label={isLogin ? 'Log in' : 'Sign up'}>
        <h2 className="text-2xl font-extrabold">{isLogin ? 'Log in' : 'Create your account'}</h2>
        {!isLogin && (
          <div><label className="label" htmlFor="name">Name</label>
            <input id="name" className="field" required value={form.name} onChange={set('name')} /></div>
        )}
        <div><label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="field" required value={form.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" minLength={6} className="field" required value={form.password} onChange={set('password')} /></div>
        {!isLogin && (
          <div><label className="label" htmlFor="adminCode">Admin code (optional)</label>
            <input id="adminCode" className="field" value={form.adminCode} onChange={set('adminCode')} /></div>
        )}
        {error && <p role="alert" className="rounded-lg bg-coral/10 px-3 py-2 text-sm font-medium text-coral">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Sign up'}</button>
        <p className="text-sm text-ink/70">
          {isLogin ? 'New here? ' : 'Already have an account? '}
          <Link className="font-bold text-violet underline" to={isLogin ? '/register' : '/login'}>
            {isLogin ? 'Create an account' : 'Log in'}
          </Link>
        </p>
      </form>
    </div>
  );
}
