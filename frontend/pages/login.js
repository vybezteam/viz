import { useEffect, useState } from 'react';
import SetUsername from '../components/SetUsername';

export default function Login() {
  const [user, setUser] = useState(null);
  const [needsHandle, setNeedsHandle] = useState(false);

  useEffect(() => {
    // Check if user is logged in and if username is set
    async function fetchUser() {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/api/me`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setNeedsHandle(!data.username);
      }
    }
    fetchUser();
  }, []);

  const handleLogin = () => {
    window.location.href = `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/auth/google`;
  };

  if (user && needsHandle) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
        <SetUsername onSet={() => window.location.reload()} />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <h2 className="text-2xl font-bold mb-4">Sign in to Viz by Vybez</h2>
      <button
        onClick={handleLogin}
        className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Sign in with Google
      </button>
    </div>
  );
}
