
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';

export default function WatchPage() {
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportSuccess, setReportSuccess] = useState('');
  const [reportError, setReportError] = useState('');
  async function handleReportSubmit(e) {
    e.preventDefault();
    setReportLoading(true);
    setReportError('');
    setReportSuccess('');
    try {
      const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      await axios.post(`${API_BASE}/api/videos/${id}/report`, { reason: reportReason }, { withCredentials: true });
      setReportSuccess('Report submitted. Thank you!');
      setShowReport(false);
      setReportReason('');
    } catch (e) {
      setReportError('Failed to submit report');
    } finally {
      setReportLoading(false);
    }
  }
  const router = useRouter();
  const { id } = router.query;
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recommended, setRecommended] = useState([]);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const videoRef = useRef();
  const [viewReported, setViewReported] = useState(false);

  useEffect(() => {
    if (!id) return;
    async function fetchVideo() {
      setLoading(true);
      try {
        const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
        const res = await axios.get(`${API_BASE}/api/videos/${id}`);
        setVideo(res.data);
      } catch {}
      setLoading(false);
    }
    fetchVideo();
  }, [id]);

  useEffect(() => {
    // Fetch recommended videos
    async function fetchRecommended() {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
        const res = await axios.get(`${API_BASE}/api/discover/random`);
        setRecommended(res.data.filter(v => v.id !== Number(id)));
      } catch {}
    }
    if (id) fetchRecommended();
  }, [id]);

  useEffect(() => {
    // Fetch comments
    async function fetchComments() {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
        const res = await axios.get(`${API_BASE}/api/comments?video_id=${id}`);
        setComments(res.data || []);
      } catch {}
    }
    if (id) fetchComments();
  }, [id]);

  // View reporting logic
  useEffect(() => {
    if (!video || !videoRef.current) return;
    let watched = 0;
    let lastTime = 0;
    const el = videoRef.current;
    function onTimeUpdate() {
      const current = el.currentTime;
      if (current > lastTime) {
        watched += current - lastTime;
      }
      lastTime = current;
      if (!viewReported) {
        if (watched >= 120 || (video.duration < 180 && watched >= 0.25 * video.duration)) {
          axios.post('/api/views', {
            video_id: video.id,
            watched_seconds: Math.floor(watched),
            video_duration: Math.floor(video.duration)
          }, { withCredentials: true });
          setViewReported(true);
        }
      }
    }
    el.addEventListener('timeupdate', onTimeUpdate);
    return () => el.removeEventListener('timeupdate', onTimeUpdate);
  }, [video, viewReported]);

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await axios.post('/api/comments', { video_id: id, text: commentText }, { withCredentials: true });
      setCommentText('');
      // Refresh comments
      const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await axios.get(`${API_BASE}/api/comments?video_id=${id}`);
      setComments(res.data || []);
    } catch {}
  }

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (!video) return <div className="p-8 text-center text-red-600">Video not found</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-6 max-w-7xl mx-auto p-4">
      {/* Main video area */}
      <div className="flex-1 min-w-0">
        <div className="bg-black rounded-lg overflow-hidden aspect-video mb-4">
          <video
            ref={videoRef}
            src={`https://${process.env.NEXT_PUBLIC_AWS_S3_URL || 'vizbyvybez-videos.s3.amazonaws.com'}/${video.s3_key}`}
            poster={video.thumbnail
              ? `https://${process.env.NEXT_PUBLIC_AWS_S3_URL || 'vizbyvybez-videos.s3.amazonaws.com'}/${video.thumbnail}`
              : 'https://placehold.co/600x400?text=No+Thumbnail&font=roboto'}
            controls
            className="w-full h-full object-contain bg-black"
          />
        </div>
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-2xl font-bold">{video.title}</h1>
          <button
            className="ml-2 px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
            onClick={() => setShowReport(true)}
            title="Report abuse"
          >
            Report
          </button>
        </div>
        {/* Report Modal */}
        {showReport && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded shadow-lg p-8 w-full max-w-md relative">
              <button className="absolute top-2 right-2 text-gray-500" onClick={() => setShowReport(false)}>&times;</button>
              <h2 className="text-xl font-bold mb-4">Report Video</h2>
              <form onSubmit={handleReportSubmit} className="space-y-4">
                <div>
                  <label className="block text-gray-700">Reason</label>
                  <textarea
                    className="w-full border rounded px-3 py-2"
                    value={reportReason}
                    onChange={e => setReportReason(e.target.value)}
                    required
                    placeholder="Describe the issue (spam, abuse, copyright, etc.)"
                  />
                </div>
                <button type="submit" className="bg-red-600 text-white px-4 py-2 rounded w-full" disabled={reportLoading}>{reportLoading ? 'Reporting...' : 'Submit Report'}</button>
                {reportError && <div className="text-red-500 mt-2">{reportError}</div>}
                {reportSuccess && <div className="text-green-600 mt-2">{reportSuccess}</div>}
              </form>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-2">
          <span>{video.views || 0} views</span>
          <span>• {new Date(video.created_at).toLocaleDateString()}</span>
        </div>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-lg font-bold">
            {video.user_name ? video.user_name[0] : 'U'}
          </div>
          <div>
            <div className="font-semibold">{video.user_name || 'User'}</div>
            <div className="text-xs text-gray-500">@{video.user_username || 'user'}</div>
          </div>
          {/* Upvote/Downvote buttons placeholder */}
          <div className="ml-auto flex gap-2">
            <button className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200 flex items-center gap-1">
              👍 <span>{video.upvotes ?? 0}</span>
            </button>
            <button className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200 flex items-center gap-1">
              👎 <span>{video.downvotes ?? 0}</span>
            </button>
          </div>
        </div>
        <div className="bg-gray-100 rounded p-3 mb-4">
          <div className="whitespace-pre-line">{video.description}</div>
        </div>
        {/* Comments section */}
        <div className="mt-6">
          <h2 className="text-lg font-semibold mb-2">Comments</h2>
          <form onSubmit={handleCommentSubmit} className="flex gap-2 mb-4">
            <input
              type="text"
              className="flex-1 border rounded px-3 py-2"
              placeholder="Add a comment..."
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
            />
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Comment</button>
          </form>
          <div className="space-y-4">
            {comments.length === 0 && <div className="text-gray-500">No comments yet.</div>}
            {comments.map((c, i) => (
              <div key={i} className="bg-white rounded p-2 shadow-sm">
                <div className="font-semibold text-sm">{c.user_name || 'User'}</div>
                <div className="text-xs text-gray-400 mb-1">{new Date(c.created_at).toLocaleString()}</div>
                <div>{c.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Recommended sidebar */}
      <div className="w-full lg:w-96 flex-shrink-0">
        <h2 className="text-lg font-semibold mb-3">Recommended</h2>
        <div className="space-y-4">
          {recommended.length === 0 && <div className="text-gray-500">No recommendations.</div>}
          {recommended.map((v) => (
            <div key={v.id} className="flex gap-3 cursor-pointer" onClick={() => router.push(`/watch/${v.id}`)}>
              <img
                src={v.thumbnail
                  ? `https://${process.env.NEXT_PUBLIC_AWS_S3_URL || 'vizbyvybez-videos.s3.amazonaws.com'}/${v.thumbnail}`
                  : 'https://placehold.co/160x90?text=No+Thumbnail&font=roboto'}
                alt={v.title}
                className="w-32 h-20 object-cover rounded"
              />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm line-clamp-2">{v.title}</div>
                <div className="text-xs text-gray-500">{v.user_name || 'User'}</div>
                <div className="text-xs text-gray-400">{v.views || 0} views</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
