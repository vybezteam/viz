
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import dynamic from 'next/dynamic';
const Comments = dynamic(() => import('../../components/Comments'), { ssr: false });
import VoteButtons from '../../components/VoteButtons';

export default function ProfilePage() {
  const router = useRouter();
  const { username } = router.query;
  const [user, setUser] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!username) return;
    async function fetchProfile() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/api/profile/${username}`);
        if (!res.ok) throw new Error('User not found');
        const data = await res.json();
        setUser(data.user);
        setVideos(data.videos);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [username]);

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto p-4">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-full bg-gray-300 flex items-center justify-center text-2xl font-bold">
          @{user.username?.[0]?.toUpperCase()}
        </div>
        <div className="text-xl font-semibold">{user.display_name || user.username}</div>
      </div>
      <div className="flex flex-col gap-6">
        {videos.map(video => (
          <div key={video.id} className="border rounded p-2">
            <a href={`/watch/${video.id}`}>
              <img
                src={
                      video.thumbnail
                        ? `https://${process.env.NEXT_PUBLIC_AWS_S3_URL || 'vizbyvybez-videos.s3.amazonaws.com'}/${video.thumbnail}`
                        : 'https://placehold.co/600x400?text=No+Thumbnail&font=roboto'
                }
                alt={video.title}
                className="w-full h-32 object-cover rounded cursor-pointer mb-2"
              />
            </a>
            <div className="font-semibold">{video.title}</div>
            <div className="text-xs text-gray-500 mb-1">{video.views || 0} views</div>
            <div className="text-sm text-gray-600 mb-1">{video.description}</div>
            <video src={`https://${process.env.NEXT_PUBLIC_AWS_S3_URL || 'vizbyvybez-videos.s3.amazonaws.com'}/${video.s3_key}`} controls className="w-full max-h-64" />
            <div className="text-xs text-gray-400 mt-1">{new Date(video.created_at).toLocaleString()}</div>
            {/* Voting UI */}
            <VoteButtons
              video={video}
              currentUser={null}
              onVote={delta => setVideos(videos => videos.map(v => v.id === video.id ? { ...v, vote_score: (v.vote_score || 0) + delta } : v))}
            />
            {/* Comments */}
            <Comments videoId={video.id} currentUser={null} />
          </div>
        ))}
      </div>
    </div>
  );
}
