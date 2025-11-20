import React, { useState, useEffect } from 'react';
import axios from 'axios';


export default function Comments({ videoId, currentUser }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Use backend URL for API
  const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

  // Fetch comments for this video
  useEffect(() => {
    async function fetchComments() {
      setLoading(true);
      try {
        const res = await axios.get(`${API_BASE}/api/comments?video_id=${videoId}`);
        setComments(res.data);
      } catch {
        setComments([]);
      }
      setLoading(false);
    }
    fetchComments();
  }, [videoId]);

  // Track user votes for comments
  const [userVotes, setUserVotes] = useState({});
  useEffect(() => {
    async function fetchVotes() {
      if (!currentUser) return;
      const votes = {};
      await Promise.all(comments.map(async c => {
        try {
          const res = await axios.get(`${API_BASE}/api/vote?target_type=comment&target_id=${c.id}`, { withCredentials: true });
          votes[c.id] = res.data.value;
        } catch { votes[c.id] = 0; }
      }));
      setUserVotes(votes);
    }
    fetchVotes();
  }, [comments, currentUser]);

  // Voting handler for comments
  async function handleVote(commentId, value) {
    if (!currentUser) return;
    if (userVotes[commentId] === value) return;
    try {
      await axios.post(`${API_BASE}/api/vote`, {
        target_type: 'comment',
        target_id: commentId,
        value,
      }, { withCredentials: true });
      setComments(comments => comments.map(c => c.id === commentId ? { ...c, vote_score: (c.vote_score || 0) + value } : c));
      setUserVotes(votes => ({ ...votes, [commentId]: value }));
    } catch {}
  }

  // Add comment
  async function handleAddComment(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await axios.post(`${API_BASE}/api/comments`, { video_id: videoId, text }, { withCredentials: true });
      setText('');
      setShowForm(false);
      // Refetch comments
      const res = await axios.get(`${API_BASE}/api/comments?video_id=${videoId}`);
      setComments(res.data);
    } catch {}
  }

  return (
    <div className="mt-4">
      <h4 className="font-semibold mb-2">Comments</h4>
      {loading ? <div>Loading...</div> : (
        <div className="space-y-2">
          {comments.length === 0 && <div>No comments yet.</div>}
          {comments.map(comment => (
            <div key={comment.id} className="border rounded p-2 bg-gray-50">
              <div className="text-sm font-semibold">@{comment.user_username}</div>
              <div className="text-gray-700 mb-1">{comment.text}</div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>{new Date(comment.created_at).toLocaleString()}</span>
                <button
                  onClick={() => handleVote(comment.id, 1)}
                  className={userVotes[comment.id] === 1 ? 'ml-2 text-green-700 font-bold' : 'ml-2 text-green-600'}
                >▲</button>
                <span>{comment.vote_score || 0}</span>
                <button
                  onClick={() => handleVote(comment.id, -1)}
                  className={userVotes[comment.id] === -1 ? 'text-red-700 font-bold' : 'text-red-600'}
                >▼</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {currentUser && (
        <>
          <button
            className="mt-2 mb-2 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
            onClick={() => setShowForm(f => !f)}
          >
            {showForm ? 'Cancel' : 'Add a comment'}
          </button>
          {showForm && (
            <form onSubmit={handleAddComment} className="mt-2 flex gap-2">
              <input value={text} onChange={e => setText(e.target.value)} className="flex-1 border p-1 rounded" placeholder="Add a comment..." />
              <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded">Post</button>
            </form>
          )}
        </>
      )}
// Add state for show/hide form
const [showForm, setShowForm] = useState(false);
    </div>
  );
}
