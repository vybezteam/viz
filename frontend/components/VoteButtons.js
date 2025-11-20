import { useState } from 'react';
import axios from 'axios';

export default function VoteButtons({ video, currentUser, onVote }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleVote(delta) {
    if (!video || !video.id) return;
    setLoading(true);
    setError('');
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/api/videos/${video.id}/vote`,
        { delta },
        { withCredentials: true }
      );
      if (onVote) onVote(delta);
    } catch (e) {
      setError('Vote failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2 mt-2">
      <button
        className="px-2 py-1 rounded bg-gray-200 hover:bg-blue-200 disabled:opacity-50"
        onClick={() => handleVote(1)}
        disabled={loading}
        aria-label="Upvote"
      >
        👍
      </button>
      <span className="font-semibold">{video.vote_score || 0}</span>
      <button
        className="px-2 py-1 rounded bg-gray-200 hover:bg-red-200 disabled:opacity-50"
        onClick={() => handleVote(-1)}
        disabled={loading}
        aria-label="Downvote"
      >
        👎
      </button>
      {error && <span className="text-xs text-red-500 ml-2">{error}</span>}
    </div>
  );
}
