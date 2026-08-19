'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '../../lib/api';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const router = useRouter();

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const hasVerified = useRef(false); // prevents duplicate calls (React Strict Mode)

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('No verification token provided in the URL.');
      return;
    }

    if (hasVerified.current) return;
    hasVerified.current = true;

    const verifyEmail = async () => {
      try {
        const res = await api.get(`/auth/verify-email?token=${token}`);
        setStatus('success');
        setMessage(res.data.message || 'Email verified successfully!');

        setTimeout(() => {
          router.push('/login');
        }, 3000);
      } catch (err: any) {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Verification failed. The link might be invalid or expired.');
      }
    };

    verifyEmail();
  }, [token, router]);

  return (
    <div className="relative z-10 text-center">
      <h1 className="text-2xl font-bold mb-4">Email Verification</h1>

      {status === 'loading' && (
        <div className="flex flex-col items-center gap-4 text-textMuted">
          <svg className="w-8 h-8 animate-spin text-primary" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          <p>Verifying your email address...</p>
        </div>
      )}

      {status === 'success' && (
        <div>
          <div className="mb-6 p-4 rounded-lg bg-success/10 border border-success/20 text-success">
            {message} <br /> Redirecting to login...
          </div>
          <Link href="/login" className="inline-block px-6 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-lg font-medium transition-colors">
            Go to Login
          </Link>
        </div>
      )}

      {status === 'error' && (
        <div>
          <div className="mb-6 p-4 rounded-lg bg-error/10 border border-error/20 text-error">
            {message}
          </div>
          <Link href="/register" className="inline-block px-6 py-2.5 bg-surface border border-white/10 hover:bg-white/5 text-white rounded-lg font-medium transition-colors">
            Back to Sign Up
          </Link>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 text-textMain">
      <div className="w-full max-w-md bg-surface p-8 rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/20 rounded-full blur-3xl"></div>
        <Suspense fallback={<div className="text-center text-textMuted">Loading...</div>}>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </div>
  );
}