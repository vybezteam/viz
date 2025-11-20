import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

const PLAYLIST_TYPES = [
  { value: 'series', label: 'Series', desc: 'Episodes / Story, Ordered by Episode #' },
  { value: 'mixtape', label: 'Mixtape', desc: 'Vibe / Mood, Tag-based / Collaborative' },
  { value: 'stack', label: 'The Stack', desc: 'Watch Later, Max 50' },
  { value: 'list', label: 'List', desc: 'Curation / Info, User Annotations' },
];

export default function PlaylistsPage() {
  const [playlists, setPlaylists] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'series', description: '', tags: '', notes: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => { fetchPlaylists(); }, []);

  async function fetchPlaylists() {
    try {
      const res = await axios.get(`${API_BASE}/api/playlists`, { withCredentials: true });
      setPlaylists(res.data);
    } catch {
      setError('Failed to load playlists');
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      const payload = { ...form };
      if (form.type !== 'mixtape') delete payload.tags;
      if (form.type !== 'list') delete payload.notes;
      await axios.post(`${API_BASE}/api/playlists`, payload, { withCredentials: true });
      setSuccess('Playlist created!');
      setShowForm(false);
      setForm({ name: '', type: 'series', description: '', tags: '', notes: '' });
      fetchPlaylists();
    } catch (e) {
      setError(e?.response?.data?.error || 'Create failed');
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Your Playlists</h1>
        <button className="bg-blue-600 text-white px-4 py-2 rounded" onClick={() => setShowForm(v => !v)}>
          {showForm ? 'Cancel' : 'New Playlist'}
        </button>
      </div>
      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded shadow p-4 mb-6 space-y-4">
          <div>
            <label className="block font-semibold">Name</label>
            <input className="w-full border p-2 rounded" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="block font-semibold">Type</label>
            <select className="w-full border p-2 rounded" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              {PLAYLIST_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <div className="text-xs text-gray-500 mt-1">{PLAYLIST_TYPES.find(t => t.value === form.type)?.desc}</div>
          </div>
          <div>
            <label className="block font-semibold">Description</label>
            <textarea className="w-full border p-2 rounded" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          {form.type === 'mixtape' && (
            <div>
              <label className="block font-semibold">Tags (comma separated)</label>
              <input className="w-full border p-2 rounded" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
            </div>
          )}
          {form.type === 'list' && (
            <div>
              <label className="block font-semibold">Notes</label>
              <textarea className="w-full border p-2 rounded" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          )}
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Create</button>
          {error && <div className="text-red-600">{error}</div>}
          {success && <div className="text-green-600">{success}</div>}
        </form>
      )}
      <div className="grid gap-4">
        {playlists.length === 0 && <div className="text-gray-400">No playlists yet.</div>}
        {playlists.map(pl => (
          <div key={pl.id} className="bg-white rounded shadow p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-bold text-lg">{pl.name} <span className="text-xs bg-gray-200 rounded px-2 py-1 ml-2">{pl.type}</span></div>
              <div className="text-gray-500 text-sm mb-1">{pl.description}</div>
              {pl.type === 'mixtape' && pl.tags && <div className="text-xs text-blue-700">Tags: {pl.tags.join(', ')}</div>}
              {pl.type === 'list' && pl.notes && <div className="text-xs text-green-700">Notes: {pl.notes}</div>}
            </div>
            <a href={`/playlists/${pl.id}`} className="mt-2 sm:mt-0 bg-blue-100 text-blue-700 px-3 py-1 rounded text-sm text-center">View</a>
          </div>
        ))}
      </div>
    </div>
  );
}
