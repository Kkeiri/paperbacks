import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context';

export default function Welcome() {
  const [tab, setTab] = useState('login');
  const [role, setRole] = useState('customer');
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const { login } = useAuth();
  const navigate = useNavigate();

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const switchTab = (t) => {
    setTab(t);
    setMsg({ text: '', type: '' });
  };

  const submit = async (e) => {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();
    try {
      if (tab === 'register') {
        await api('/auth/register', {
          method: 'POST',
          body: { name: form.name.trim(), email, password: form.password },
        });
        setTab('login');
        setMsg({ text: 'Account created! You can now log in.', type: 'success' });
        return;
      }
      const { token, user } = await api('/auth/login', {
        method: 'POST',
        body: { email, password: form.password },
      });
      if (role === 'admin' && user.role !== 'admin') throw new Error('This is not an admin account.');
      if (role === 'customer' && user.role === 'admin') throw new Error('Please choose "Admin" to log in.');
      login(token, user);
      navigate(user.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setMsg({ text: err.message, type: 'error' });
    }
  };

  return (
    <div className="welcome-hero">
      <div className="auth-card">
        <h1>Paperbacks</h1>

        <div className="auth-tabs">
          <button className={`tab-btn ${tab === 'login' ? 'active' : ''}`} type="button" onClick={() => switchTab('login')}>
            Log In
          </button>
          <button className={`tab-btn ${tab === 'register' ? 'active' : ''}`} type="button" onClick={() => switchTab('register')}>
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={submit}>
          {tab === 'login' && (
            <>
              <label className="label" htmlFor="role">Log in as:</label>
              <select id="role" className="field" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="customer">Customer</option>
                <option value="admin">Admin</option>
              </select>
            </>
          )}

          {tab === 'register' && (
            <>
              <label className="label" htmlFor="name">Full Name:</label>
              <input id="name" className="field" required value={form.name} onChange={set('name')} />
            </>
          )}

          <label className="label" htmlFor="email">Email:</label>
          <input id="email" type="email" className="field" required value={form.email} onChange={set('email')} />

          <label className="label" htmlFor="password">Password:</label>
          <input
            id="password"
            type="password"
            className="field"
            required
            minLength={tab === 'register' ? 6 : undefined}
            value={form.password}
            onChange={set('password')}
          />

          <button className="btn" type="submit">
            {tab === 'login' ? 'Log In' : 'Create Account'}
          </button>

          {tab === 'login' && (
            <Link to="/forgot-password" className="link text-sm text-center mt-3">
              Forgot password?
            </Link>
          )}
        </form>

        <p className={`auth-message ${msg.type}`}>{msg.text}</p>
      </div>
    </div>
  );
}