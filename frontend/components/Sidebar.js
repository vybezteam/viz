import Link from 'next/link';
import { useState } from 'react';
import NotificationBell from './NotificationBell';

const menu = [
  { href: '/discover', label: 'Discover', icon: '🔍' },
  { href: '/playlists', label: 'Playlists', icon: '🎵' },
  { href: '/studio', label: 'Studio', icon: '🎬' },
  { href: '/upload', label: 'Upload', icon: '⬆️' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
  { href: '/profile', label: 'Profile', icon: '👤' },
];

export default function Sidebar() {
  // Mock notification count (replace with real API call)
  const [notifCount] = useState(3);

  return (
    <aside className="h-screen w-56 bg-white border-r shadow-sm flex flex-col py-6 px-4 fixed top-0 left-0 z-40">
      <div className="mb-8 flex items-center justify-between">
        <span className="text-2xl font-extrabold text-purple-700 tracking-tight">Viz by Vybez</span>
        <NotificationBell count={notifCount} onClick={() => alert('Show notifications dropdown (to implement)')} />
      </div>
      <nav className="flex-1 flex flex-col gap-2">
        {menu.map(item => (
          <Link key={item.href} href={item.href} className="flex items-center gap-3 px-3 py-2 rounded hover:bg-purple-50 text-gray-700 font-medium transition">
            <span className="text-lg">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
        <div className="mt-6">
          <Link href="/activity" className="flex items-center gap-3 px-3 py-2 rounded bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100 transition">
            <span className="text-lg">⚡</span>
            <span>Recent Activity</span>
          </Link>
        </div>
      </nav>
    </aside>
  );
}
