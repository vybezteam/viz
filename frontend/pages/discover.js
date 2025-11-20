import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
const Comments = dynamic(() => import('../components/Comments'), { ssr: false });

function VideoShelf({ title, videos, currentUser, onDelete, onVote }) {
  // Defensive: ensure videos is always an array
  const safeVideos = Array.isArray(videos) ? videos : [];
  return (
    <div className="mb-8">
      <h2 className="text-2xl font-bold mb-4">{title}</h2>
      <div className="overflow-x-auto pb-2">
        <div
          className="grid grid-flow-col auto-cols-[minmax(320px,1fr)] gap-6"
          style={{ minHeight: '420px' }}
        >
          {safeVideos.length === 0 && <div className="text-gray-500">No videos.</div>}
          {safeVideos.map(video => (
            <div key={video.id} className="bg-white rounded shadow p-4 flex flex-col">
              <h3 className="text-lg font-semibold mb-2">{video.title}</h3>
              <div className="text-xs text-gray-500 mb-1">{video.views || 0} views</div>
              <p className="mb-2 text-gray-700 line-clamp-2">{video.description}</p>
              <div className="mb-2 text-sm text-gray-500 flex items-center gap-2">
                <span>By</span>
                <Link href={`/profile/${video.user_username}`} className="text-blue-600 hover:underline">
                  @{video.user_username}
                </Link>
                <span>• {new Date(video.created_at).toLocaleString()}</span>
              </div>
              <a href={`/watch/${video.id}`}> {/* fixed typo here */}
                <img
                  src={
                    video.thumbnail
                      ? `https://${process.env.NEXT_PUBLIC_AWS_S3_URL || 'vizbyvybez-videos.s3.amazonaws.com'}/${video.thumbnail}`
                      : 'https://placehold.co/600x400?text=No+Thumbnail&font=roboto'
                  }
                  alt={video.title}
                  className="w-full h-40 object-cover rounded cursor-pointer mb-2"
                />
              </a>
              {currentUser && video.user_id === currentUser.id && (
                <button
                  onClick={() => onDelete(video.id)}
                  className="mt-2 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                >
                  Delete
                </button>
              )}
              <div className="mt-2">
                <span className="mr-2">Upvotes: {video.vote_score || 0}</span>
              </div>
              {/* Comments */}
              <Comments videoId={video.id} currentUser={currentUser} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Discover() {
  const [shelves, setShelves] = useState({
    topUpvoted: [],
    friends: [],
    random: [],
    curated: [],
    fresh: [],
  });
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      const [topUpvoted, friends, random, curated, fresh] = await Promise.all([
        fetch('/api/discover/top-upvoted').then(r => r.json()),
        fetch('/api/discover/friends').then(r => r.json()).catch(() => []),
        fetch('/api/discover/random').then(r => r.json()),
        fetch('/api/discover/curated').then(r => r.json()),
        fetch('/api/discover/fresh').then(r => r.json()),
      ]);
      setShelves({ topUpvoted, friends, random, curated, fresh });
      setLoading(false);
    }
    fetchAll();
    async function fetchMe() {
      try {
        const res = await fetch('/api/me', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data);
        }
      } catch {}
    }
    fetchMe();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this video?')) return;
    const res = await fetch(`/api/videos/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      setShelves(shelves => {
        const update = {};
        for (const key in shelves) {
          update[key] = shelves[key].filter(v => v.id !== id);
        }
        return update;
      });
    } else {
      alert('Failed to delete video');
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8">
      <h1 className="text-4xl font-bold mb-8 text-center">Discover</h1>
      {loading ? (
        <p className="text-center">Loading...</p>
      ) : (
        <>
          <VideoShelf title="Top Upvoted" videos={shelves.topUpvoted} currentUser={currentUser} onDelete={handleDelete} />
          <VideoShelf title="What My Friends Are Doing" videos={shelves.friends} currentUser={currentUser} onDelete={handleDelete} />
          <VideoShelf title="Random" videos={shelves.random} currentUser={currentUser} onDelete={handleDelete} />
          <VideoShelf title="Curated" videos={shelves.curated} currentUser={currentUser} onDelete={handleDelete} />
          <VideoShelf title="Fresh (What’s New)" videos={shelves.fresh} currentUser={currentUser} onDelete={handleDelete} />
        </>
      )}
    </div>
  );
}
