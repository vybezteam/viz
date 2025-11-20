import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Feed() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/discover');
  }, [router]);
  return null;
}
