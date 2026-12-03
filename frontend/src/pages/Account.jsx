import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context';
import { PasswordCard } from '../components/PasswordUI';

export default function Account() {
  const { updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', address: '' });
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });

  useEffect(() => {
    api('/users/me').then((u) =>
      setProfile({ name: u.name, email: u.email, phone: u.phone || '', address: u.address || '' })
    );
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api('/users/me', {
        method: 'PUT',
        body: { name: profile.name, phone: profile.phone, address: profile.address },
      });
      updateUser({ name: profile.name });
      setProfileMsg({ text: 'Profile saved.', type: 'success' });
    } catch (err) {
      setProfileMsg({ text: err.message, type: 'error' });
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/welcome');
  };

  return (
    <section>
      <h2 className="section-title">Account Settings</h2>

      <form
        onSubmit={saveProfile}
        className="bg-white border border-line rounded-3xl shadow-md p-6 sm:p-8 mb-6"
      >
        <h3 className="text-xl font-bold text-brand">My Information</h3>
        <label className="label">Full Name
          <input className="field" required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
        </label>
        <label className="label">Email (cannot be changed)
          <input className="field bg-sand" disabled value={profile.email} />
        </label>
        <label className="label">Contact Number
          <input className="field" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
        </label>
        <label className="label">Default Delivery Address
          <textarea className="field" rows={3} value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
        </label>
        <button className="btn mt-4" type="submit">Save Changes</button>
        <p className={`auth-message ${profileMsg.type}`}>{profileMsg.text}</p>
      </form>

      <PasswordCard full />

      <div className="mt-6 flex flex-col gap-4 rounded-3xl border border-line bg-white p-6 shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h3 className="text-xl font-bold text-brand">Log Out</h3>
          <p className="text-sm text-gray-600">Sign out of your Paperbacks account on this device.</p>
        </div>
        <button
          type="button"
          className="btn-danger !rounded-xl !px-6 !py-3 !text-base"
          onClick={handleLogout}
        >
          Log Out
        </button>
      </div>
    </section>
  );
}