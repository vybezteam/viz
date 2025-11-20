import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function ProfileRedirect() {
  const router = useRouter();

  useEffect(() => {
    async function fetchMe() {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/api/me`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data.username) {
          router.replace(`/profile/${data.username}`);
        } else {
          router.replace('/login');
        }
      } else {
        router.replace('/login');
      }
    }
    fetchMe();
  }, [router]);

  return <div className="p-8 text-center">Redirecting...</div>;
}
