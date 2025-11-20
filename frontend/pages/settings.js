import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

export default function Settings() {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ name: '', username: '', profilePic: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function fetchMe() {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/api/me`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setForm({ name: data.name || '', username: data.username || '', profilePic: data.profile_pic || '' });
      } else {
        router.replace('/login');
      }
    }
    fetchMe();
  }, [router]);

  const handleChange = e => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSave = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/api/settings`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update settings');
      setSuccess('Settings updated!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to delete your account? This cannot be undone.')) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/api/delete-account`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to delete account');
      setSuccess('Account deleted. Redirecting...');
      setTimeout(() => router.replace('/'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="max-w-lg mx-auto p-6 bg-white rounded shadow mt-8">
      <h2 className="text-2xl font-bold mb-4">Settings</h2>
      <form onSubmit={handleSave} className="flex flex-col gap-4">
        <label className="flex flex-col">
          Display Name
          <input name="name" value={form.name} onChange={handleChange} className="border px-2 py-1 rounded" />
        </label>
        <label className="flex flex-col">
          Handle (@username)
          <input name="username" value={form.username} onChange={handleChange} className="border px-2 py-1 rounded" minLength={3} maxLength={32} required />
        </label>
        <label className="flex flex-col">
          Profile Picture URL
          <input name="profilePic" value={form.profilePic} onChange={handleChange} className="border px-2 py-1 rounded" />
        </label>
        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700" disabled={loading}>
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
      <button onClick={handleDeleteAccount} className="mt-6 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700" disabled={loading}>
        Delete Account
      </button>
      {error && <div className="text-red-600 mt-2">{error}</div>}
      {success && <div className="text-green-600 mt-2">{success}</div>}
    </div>
  );
}
