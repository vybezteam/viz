


import { useState, useEffect } from 'react';
import Image from 'next/image';
import axios from 'axios';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

export default function VizStudio() {
  const [editVideo, setEditVideo] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', thumbnail: '', visibility: 'public' });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  const [videos, setVideos] = useState([]);
  const [form, setForm] = useState({
    title: '', description: '', thumbnail: '', visibility: 'public', scheduled_at: '', status: 'draft', video: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({ name: '', username: '', avatar: '', bio: '', banner: '' });
  const [settingsMsg, setSettingsMsg] = useState('');
  const [settingsErr, setSettingsErr] = useState('');
  const [deleteMsg, setDeleteMsg] = useState('');
  const [deleteErr, setDeleteErr] = useState('');

  // Analytics
  const totalViews = videos.reduce((sum, v) => sum + (v.views || 0), 0);
  const totalUpvotes = videos.reduce((sum, v) => sum + (v.vote_score || 0), 0);
  const totalComments = videos.reduce((sum, v) => sum + (v.comments || 0), 0);
  const engagementRate = videos.length ? Math.round((totalUpvotes + totalComments) / videos.length) : 0;
  const bestVideo = videos.reduce((best, v) => (v.views > (best?.views || 0) ? v : best), null);

  useEffect(() => {
    fetchVideos();
    fetchUser();
  }, []);

  async function fetchUser() {
    try {
      const res = await axios.get(`${API_BASE}/api/me`, { withCredentials: true });
      setUser(res.data);
      setSettings({
        name: res.data.name || '',
        username: res.data.username || '',
        avatar: res.data.avatar || '',
        bio: res.data.bio || '',
        banner: res.data.banner || '',
      });
    } catch {}
  }

  async function fetchVideos() {
    try {
      const res = await axios.get(`${API_BASE}/api/videos`, { withCredentials: true });
      setVideos(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      setError('Failed to load videos');
    }
  }


  function handleChange(e) {
    const { name, value, files } = e.target;
    if (name === 'video') {
      setForm(f => ({ ...f, video: files[0] }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  }

  async function handleUpload(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v) data.append(k, v);
      });
      await axios.post(`${API_BASE}/api/upload`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true,
      });
      setSuccess('Video uploaded!');
      setForm({ title: '', description: '', thumbnail: '', visibility: 'public', scheduled_at: '', status: 'draft', video: null });
      setShowUpload(false);
      fetchVideos();
    } catch (e) {
      setError('Upload failed');
    } finally {
      setLoading(false);
    }
  }

async function handleDelete(id) {
  if (!window.confirm('Delete this video?')) return;
  try {
    await axios.delete(`${API_BASE}/api/videos/${id}`, { withCredentials: true });
    fetchVideos();
  } catch {
    setError('Delete failed');
  }
}


  // Open edit modal and populate form
  function handleEditOpen(video) {
    setEditVideo(video);
    setEditForm({
      title: video.title || '',
      description: video.description || '',
      thumbnail: video.thumbnail || '',
      visibility: video.visibility || 'public',
    });
    setEditError('');
    setEditSuccess('');
  }

  // Handle edit form changes
  function handleEditChange(e) {
    const { name, value, files } = e.target;
    if (name === 'thumbnail' && files && files[0]) {
      setEditForm(f => ({ ...f, thumbnail: files[0] }));
    } else {
      setEditForm(f => ({ ...f, [name]: value }));
    }
  }

  // Submit edit
  async function handleEditSubmit(e) {
    e.preventDefault();
    setEditLoading(true);
    setEditError('');
    setEditSuccess('');
    try {
      let thumbUrl = editForm.thumbnail;
      // If thumbnail is a File, upload it (optional: implement backend endpoint for thumbnail upload)
      if (editForm.thumbnail && editForm.thumbnail instanceof File) {
        const data = new FormData();
        data.append('thumbnail', editForm.thumbnail);
        // TODO: implement /api/upload-thumbnail backend endpoint
        // const res = await axios.post(`${API_BASE}/api/upload-thumbnail`, data, { withCredentials: true });
        // thumbUrl = res.data.url;
        setEditError('Thumbnail upload not implemented.');
        setEditLoading(false);
        return;
      }
      await axios.patch(`${API_BASE}/api/videos/${editVideo.id}`, {
        title: editForm.title,
        description: editForm.description,
        thumbnail: thumbUrl,
        visibility: editForm.visibility,
      }, { withCredentials: true });
      setEditSuccess('Video updated!');
      setEditVideo(null);
      fetchVideos();
    } catch (e) {
      setEditError('Update failed');
    } finally {
      setEditLoading(false);
    }
  }

  function handleEditClose() {
    setEditVideo(null);
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Viz Studio</h1>
        <div className="flex space-x-4 mb-6">
          <button className={`px-4 py-2 rounded ${tab === 'dashboard' ? 'bg-blue-600 text-white' : 'bg-white border'}`} onClick={() => setTab('dashboard')}>Dashboard</button>
          <button className={`px-4 py-2 rounded ${tab === 'videos' ? 'bg-blue-600 text-white' : 'bg-white border'}`} onClick={() => setTab('videos')}>Videos</button>
          <button className={`px-4 py-2 rounded ${tab === 'settings' ? 'bg-blue-600 text-white' : 'bg-white border'}`} onClick={() => setTab('settings')}>Settings</button>
        </div>

        {tab === 'dashboard' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded shadow p-4">
                <div className="text-gray-500">Total Views</div>
                <div className="text-2xl font-bold">{totalViews}</div>
              </div>
              <div className="bg-white rounded shadow p-4">
                <div className="text-gray-500">Upvotes</div>
                <div className="text-2xl font-bold">{totalUpvotes}</div>
              </div>
              <div className="bg-white rounded shadow p-4">
                <div className="text-gray-500">Comments</div>
                <div className="text-2xl font-bold">{totalComments}</div>
              </div>
              <div className="bg-white rounded shadow p-4">
                <div className="text-gray-500">Engagement Rate</div>
                <div className="text-2xl font-bold">{engagementRate}</div>
              </div>
            </div>
            {bestVideo && (
              <div className="bg-white rounded shadow p-4 mb-8">
                <div className="text-gray-700 font-semibold mb-2">Top Video</div>
                <div className="flex items-center space-x-4">
                  <video src={bestVideo.url} className="w-32 h-20 object-cover rounded" controls />
                  <div>
                    <div className="font-bold">{bestVideo.title}</div>
                    <div className="text-gray-500 text-sm">{bestVideo.views} views</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'videos' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Your Videos</h2>
              <button className="bg-blue-600 text-white px-4 py-2 rounded" onClick={() => setShowUpload(true)}>Upload Video</button>
            </div>
            {error && <div className="text-red-500 mb-2">{error}</div>}
            {success && <div className="text-green-600 mb-2">{success}</div>}
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white rounded shadow">
                <thead>
                  <tr>
                    <th className="px-4 py-2 text-left">Title</th>
                    <th className="px-4 py-2 text-left">Status</th>
                    <th className="px-4 py-2 text-left">Views</th>
                    <th className="px-4 py-2 text-left">Upvotes</th>
                    <th className="px-4 py-2 text-left">Comments</th>
                    <th className="px-4 py-2 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {videos.map(v => (
                    <tr key={v.id} className="border-t">
                      <td className="px-4 py-2">
                        <div className="flex items-center space-x-2">
                          {v.thumbnail ? (
                            <Image src={`https://${process.env.NEXT_PUBLIC_AWS_S3_URL || 'vizbyvybez-videos.s3.amazonaws.com'}/${v.thumbnail}`} width={80} height={48} alt="thumb" className="rounded object-cover" />
                          ) : (
                            <div className="w-20 h-12 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-400">No Thumb</div>
                          )}
                          <span>{v.title}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2">{v.status}</td>
                      <td className="px-4 py-2">{v.views}</td>
                      <td className="px-4 py-2">{v.vote_score}</td>
                      <td className="px-4 py-2">{v.comments}</td>
                      <td className="px-4 py-2">
                        <button className="text-blue-600 hover:underline mr-2" onClick={() => handleEditOpen(v)}>Edit</button>
                        <button className="text-red-600 hover:underline mr-2" onClick={() => handleDelete(v.id)}>Delete</button>
                        <Link href={`/watch/${v.id}`} className="text-blue-600 hover:underline">View</Link>
                      </td>
        {/* Edit Video Modal */}
        {editVideo && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded shadow-lg p-8 w-full max-w-md relative">
              <button className="absolute top-2 right-2 text-gray-500" onClick={handleEditClose}>&times;</button>
              <h2 className="text-xl font-bold mb-4">Edit Video</h2>
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-700">Title</label>
                  <input className="w-full border rounded px-3 py-2" name="title" value={editForm.title} onChange={handleEditChange} required />
                </div>
                <div>
                  <label className="block text-gray-700">Description</label>
                  <textarea className="w-full border rounded px-3 py-2" name="description" value={editForm.description} onChange={handleEditChange} />
                </div>
                <div>
                  <label className="block text-gray-700">Thumbnail URL</label>
                  <input className="w-full border rounded px-3 py-2" name="thumbnail" value={typeof editForm.thumbnail === 'string' ? editForm.thumbnail : ''} onChange={handleEditChange} />
                  {/* <input type="file" name="thumbnail" accept="image/*" onChange={handleEditChange} /> */}
                </div>
                <div>
                  <label className="block text-gray-700">Visibility</label>
                  <select className="w-full border rounded px-3 py-2" name="visibility" value={editForm.visibility} onChange={handleEditChange}>
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded w-full" disabled={editLoading}>{editLoading ? 'Saving...' : 'Save Changes'}</button>
                {editError && <div className="text-red-500 mt-2">{editError}</div>}
                {editSuccess && <div className="text-green-600 mt-2">{editSuccess}</div>}
              </form>
            </div>
          </div>
        )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="max-w-lg bg-white rounded shadow p-6">
            <h2 className="text-xl font-bold mb-4">Profile Settings</h2>
            <form className="space-y-4">
              <div>
                <label className="block text-gray-700">Name</label>
                <input className="w-full border rounded px-3 py-2" name="name" value={settings.name} onChange={e => setSettings(s => ({ ...s, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-gray-700">Username</label>
                <input className="w-full border rounded px-3 py-2" name="username" value={settings.username} onChange={e => setSettings(s => ({ ...s, username: e.target.value }))} />
              </div>
              <div>
                <label className="block text-gray-700">Bio</label>
                <textarea className="w-full border rounded px-3 py-2" name="bio" value={settings.bio} onChange={e => setSettings(s => ({ ...s, bio: e.target.value }))} />
              </div>
              {/* Add avatar/banner upload if needed */}
              <button type="button" className="bg-blue-600 text-white px-4 py-2 rounded">Save</button>
            </form>
          </div>
        )}

        {showUpload && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded shadow-lg p-8 w-full max-w-md relative">
              <button className="absolute top-2 right-2 text-gray-500" onClick={() => setShowUpload(false)}>&times;</button>
              <h2 className="text-xl font-bold mb-4">Upload Video</h2>
              <form onSubmit={handleUpload} className="space-y-4">
                <div>
                  <label className="block text-gray-700">Title</label>
                  <input className="w-full border rounded px-3 py-2" name="title" value={form.title} onChange={handleChange} required />
                </div>
                <div>
                  <label className="block text-gray-700">Description</label>
                  <textarea className="w-full border rounded px-3 py-2" name="description" value={form.description} onChange={handleChange} />
                </div>
                <div>
                  <label className="block text-gray-700">Video File</label>
                  <input type="file" name="video" accept="video/*" onChange={handleChange} required />
                </div>
                <div>
                  <label className="block text-gray-700">Visibility</label>
                  <select className="w-full border rounded px-3 py-2" name="visibility" value={form.visibility} onChange={handleChange}>
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded w-full" disabled={loading}>{loading ? 'Uploading...' : 'Upload'}</button>
                {error && <div className="text-red-500 mt-2">{error}</div>}
                {success && <div className="text-green-600 mt-2">{success}</div>}
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
