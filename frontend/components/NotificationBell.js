import { useState, useEffect } from 'react';

export default function NotificationBell({ count = 0, onClick }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (count > 0) setShow(true);
    else setShow(false);
  }, [count]);
  return (
    <button
      className="relative p-2 rounded-full hover:bg-purple-100 transition"
      aria-label="Notifications"
      onClick={onClick}
    >
      <span className="text-2xl">🔔</span>
      {show && (
        <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 font-bold animate-pulse" style={{ transform: 'translate(40%,-40%)' }}>
          {count}
        </span>
      )}
    </button>
  );
}
