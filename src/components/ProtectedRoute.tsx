'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/useAuthStore';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    // Agar user authenticated nahi hai, toh login pe bhej do
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // Hydration mismatch avoid karne ke liye aur auth check hone tak loader dikhane ke liye
  if (!isMounted || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        {/* Premium pulsing glow loader */}
        <div className="relative flex items-center justify-center">
          <div className="absolute w-16 h-16 bg-primary/30 blur-xl rounded-full animate-pulse"></div>
          <svg className="w-8 h-8 text-primary animate-spin relative z-10" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
        </div>
      </div>
    );
  }

  // Agar authenticated hai, toh actual page render karo
  return <>{children}</>;
}