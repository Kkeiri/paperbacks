import { useState } from 'react';
import { api } from '../api';

export const MIN_LENGTH = 6;

const svgProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const EyeIcon = ({ off }) =>
  off ? (
    <svg {...svgProps}>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg {...svgProps}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );

const LockIcon = () => (
  <svg {...svgProps} width={26} height={26}>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const RuleIcon = ({ ok }) => (
  <svg width="20" height="20" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" fill="currentColor" />
    {ok ? (
      <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    )}
  </svg>
);

// Password input with show / hide eye
export function PasswordField({ id, label, value, onChange, action, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="font-semibold text-ink">
          {label}
          <span className="text-brand-light"> *</span>
        </label>
        {action}
      </div>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className="field !mt-0 !rounded-xl !py-3 !pr-12"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-brand"
        >
          <EyeIcon off={show} />
        </button>
      </div>
    </div>
  );
}

// Strength bar and the single rule: at least 6 characters
export function StrengthRules({ password }) {
  const len = password.length;
  const ok = len >= MIN_LENGTH;
  const filled = len === 0 ? 0 : ok ? 3 : 1;
  const color = ok ? 'bg-success' : 'bg-danger';

  return (
    <div className="mt-4">
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-1.5 rounded-full ${i < filled ? color : 'bg-gray-200'}`} />
        ))}
      </div>
      <p className="mt-3 text-sm text-gray-600">
        {ok ? 'Looks good. Your password meets the requirement.' : 'Weak password. Must contain;'}
      </p>
      <p className="mt-2 flex items-center gap-2 text-sm text-gray-700">
        <span className={ok ? 'text-success' : 'text-gray-400'}>
          <RuleIcon ok={ok} />
        </span>
        At least {MIN_LENGTH} characters
      </p>
    </div>
  );
}

// Password card
//   default: logged-in users change their password (current + new + confirm)
//   recover: forgot password page (email + new + confirm, no current password)
//   bare:    no white box around it (used inside the welcome-style card)
//   full:    stretch to the full page width (used on the Account page)
//   onDone:  called after the password was changed
export function PasswordCard({ recover = false, bare = false, full = false, onDone }) {
  const empty = { email: '', current: '', next: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [busy, setBusy] = useState(false);

  const set = (key) => (value) => setForm({ ...form, [key]: value });
  const valid =
    (!recover || form.email) &&
    (recover || form.current) &&
    form.next.length >= MIN_LENGTH &&
    form.confirm;

  const discard = () => {
    setForm(empty);
    setMsg({ text: '', type: '' });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.next !== form.confirm) {
      setMsg({ text: 'New passwords do not match.', type: 'error' });
      return;
    }
    setBusy(true);
    setMsg({ text: '', type: '' });
    try {
      if (recover) {
        await api('/auth/recover-password', {
          method: 'POST',
          body: { email: form.email.trim().toLowerCase(), newPassword: form.next },
        });
      } else {
        await api('/users/me/password', {
          method: 'PUT',
          body: { currentPassword: form.current, newPassword: form.next },
        });
      }
      setForm(empty);
      setMsg({ text: 'Password changed.', type: 'success' });
      if (onDone) onDone();
    } catch (err) {
      setMsg({ text: err.message, type: 'error' });
    }
    setBusy(false);
  };

  const shell = bare
    ? 'w-full'
    : `bg-white border border-line rounded-3xl shadow-md p-6 sm:p-8 w-full ${full ? '' : 'max-w-md'}`;

  return (
    <form onSubmit={submit} className={shell}>
      <div className="flex items-center gap-4 pb-5 border-b border-line">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-line text-ink">
          <LockIcon />
        </div>
        <div>
          <h3 className="text-xl font-bold text-ink">
            {recover ? 'Forgot Password' : 'Change Password'}
          </h3>
          <p className="text-sm text-gray-600">
            {recover
              ? 'Enter your email and set a new password.'
              : 'Update password for enhanced account security.'}
          </p>
        </div>
      </div>

      {recover && (
        <div className="mt-4">
          <label htmlFor="recover-email" className="font-semibold text-ink">
            Email
            <span className="text-brand-light"> *</span>
          </label>
          <input
            id="recover-email"
            type="email"
            className="field !mt-1.5 !rounded-xl !py-3"
            required
            value={form.email}
            onChange={(e) => set('email')(e.target.value)}
            autoComplete="email"
          />
        </div>
      )}

      <div className={full ? 'grid gap-x-4 md:grid-cols-3' : ''}>
        {!recover && (
          <PasswordField
            id="current-password"
            label="Current Password"
            value={form.current}
            onChange={set('current')}
            autoComplete="current-password"
          />
        )}

        <PasswordField
          id="new-password"
          label="New Password"
          value={form.next}
          onChange={set('next')}
          autoComplete="new-password"
        />
        <PasswordField
          id="confirm-password"
          label="Confirm New Password"
          value={form.confirm}
          onChange={set('confirm')}
          autoComplete="new-password"
          action={
            <button
              type="button"
              className="text-sm text-gray-600 hover:text-brand"
              onClick={() => set('confirm')('')}
            >
              Clear
            </button>
          }
        />
      </div>

      <StrengthRules password={form.next} />

      <div className={`mt-6 grid grid-cols-2 gap-3 ${full ? 'md:ml-auto md:max-w-sm' : ''}`}>
        <button type="button" className="btn-light !py-3 !rounded-xl !text-base" onClick={discard}>
          Discard
        </button>
        <button type="submit" className="btn !py-3 !rounded-xl !text-base" disabled={!valid || busy}>
          {busy ? 'Saving...' : 'Apply Changes'}
        </button>
      </div>

      <p className={`auth-message ${msg.type}`}>{msg.text}</p>
    </form>
  );
}