import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { MIN_LENGTH, PasswordField, StrengthRules } from '../components/PasswordUI';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setMsg({ text: 'Passwords do not match.', type: 'error' });
      return;
    }
    try {
      const res = await api('/auth/reset-password', {
        method: 'POST',
        body: { token, password: form.password },
      });
      setMsg({ text: res.message, type: 'success' });
      setDone(true);
      setTimeout(() => navigate('/welcome'), 2000);
    } catch (err) {
      setMsg({ text: err.message, type: 'error' });
    }
  };

  return (
    <div className="welcome-hero">
      <div className="auth-card">
        <h1>Reset Password</h1>

        {!token ? (
          <p className="auth-message error">
            This link is missing its token. Please request a new reset link.
          </p>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            <PasswordField
              id="reset-new"
              label="New Password"
              value={form.password}
              onChange={(v) => setForm({ ...form, password: v })}
              autoComplete="new-password"
            />
            <PasswordField
              id="reset-confirm"
              label="Confirm New Password"
              value={form.confirm}
              onChange={(v) => setForm({ ...form, confirm: v })}
              autoComplete="new-password"
              action={
                <button
                  type="button"
                  className="text-sm text-gray-600 hover:text-brand"
                  onClick={() => setForm({ ...form, confirm: '' })}
                >
                  Clear
                </button>
              }
            />
            <StrengthRules password={form.password} />
            <button
              className="btn"
              type="submit"
              disabled={done || form.password.length < MIN_LENGTH || !form.confirm}
            >
              Save New Password
            </button>
          </form>
        )}

        <p className={`auth-message ${msg.type}`}>{msg.text}</p>
        <p className="text-center text-sm mt-4">
          <Link to="/forgot-password" className="link">Request a new link</Link>
          {' · '}
          <Link to="/welcome" className="link">Log In</Link>
        </p>
      </div>
    </div>
  );
}