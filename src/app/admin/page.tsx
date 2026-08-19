'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '../../components/ProtectedRoute';
import api from '../../lib/api';
import { useAuthStore } from '../../store/useAuthStore';
import { sanitizeText } from '../../lib/sanitize';

interface AdminStats {
  totalUsers: number;
  totalInterviews: number;
  totalFeedback: number;
}

interface UserDetails {
  id: string;
  name: string;
  email: string;
  role: string;
  banned: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    // Basic frontend check - backend will also verify and throw 403 if not admin
    if (user && user.role !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }

    const fetchAdminData = async () => {
      try {
        const [statsRes, usersRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/users')
        ]);
        
        setStats(statsRes.data.stats || statsRes.data);
        setUsers(usersRes.data.users || usersRes.data);
      } catch (err: any) {
        console.error('Failed to load admin data', err);
        setError(err.response?.data?.error || 'Access Denied or failed to load data.');
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) fetchAdminData();
  }, [user, router]);

  const toggleBanStatus = async (userId: string, currentStatus: boolean) => {
    setActionLoading(userId);
    try {
      // Calling your Phase 10 backend route
      await api.patch(`/admin/users/${userId}/ban`, { banned: !currentStatus });
      
      // Update local state to reflect change instantly
      setUsers(users.map(u => u.id === userId ? { ...u, banned: !currentStatus } : u));
    } catch (err) {
      console.error('Failed to update user status', err);
      alert('Could not update user status.');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-background flex flex-col items-center justify-center text-textMuted">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          Verifying Admin Access...
        </div>
      </ProtectedRoute>
    );
  }

  if (error) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center bg-error/10 border border-error/20 p-8 rounded-2xl max-w-md">
            <svg className="w-12 h-12 text-error mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            <h2 className="text-xl font-bold text-error mb-2">Access Denied</h2>
            <p className="text-textMuted text-sm mb-6">{error}</p>
            <button onClick={() => router.push('/dashboard')} className="bg-white/10 hover:bg-white/20 px-6 py-2 rounded-lg text-sm font-semibold transition-colors">
              Return to Dashboard
            </button>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background text-textMain pb-16">
        <header className="h-16 border-b border-white/10 bg-surface flex items-center justify-between px-6 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <span className="bg-primary/20 text-primary px-2 py-1 rounded text-xs font-bold tracking-widest uppercase">Admin</span>
            <h1 className="font-bold text-lg tracking-tight">Platform Control</h1>
          </div>
          <button onClick={() => router.push('/dashboard')} className="text-sm font-medium text-textMuted hover:text-white transition-colors">
            Exit Admin
          </button>
        </header>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-8">
          
          {/* Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-surface border border-white/10 rounded-2xl p-5 relative overflow-hidden group">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              </div>
              <p className="text-3xl font-bold text-textMain">{stats?.totalUsers || 0}</p>
              <p className="text-xs font-semibold text-textMuted mt-1 uppercase tracking-wider">Total Users</p>
            </div>
            
            <div className="bg-surface border border-white/10 rounded-2xl p-5 relative overflow-hidden group">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002 2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              </div>
              <p className="text-3xl font-bold text-textMain">{stats?.totalInterviews || 0}</p>
              <p className="text-xs font-semibold text-textMuted mt-1 uppercase tracking-wider">Total Interviews</p>
            </div>

            <div className="bg-surface border border-white/10 rounded-2xl p-5 relative overflow-hidden group">
              <div className="w-10 h-10 rounded-lg bg-success/10 text-success flex items-center justify-center mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-3xl font-bold text-textMain">{stats?.totalFeedback || 0}</p>
              <p className="text-xs font-semibold text-textMuted mt-1 uppercase tracking-wider">Reports Generated</p>
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-surface border border-white/10 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-textMain">Registered Users</h3>
                <p className="text-sm text-textMuted mt-0.5">Manage platform access and monitor user accounts.</p>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-white/[0.02] border-b border-white/5 text-textMuted">
                  <tr>
                    <th className="px-6 py-4 font-semibold tracking-wider">Name & Email</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Role</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Joined Date</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Status</th>
                    <th className="px-6 py-4 font-semibold tracking-wider text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-medium text-textMain">{sanitizeText(u.name) || 'No Name'}</p>
                        <p className="text-xs text-textMuted mt-0.5">{u.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${u.role === 'ADMIN' ? 'bg-primary/20 text-primary' : 'bg-white/10 text-textMuted'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-textMuted">
                        {new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4">
                        {u.banned ? (
                          <span className="text-error bg-error/10 border border-error/20 px-2 py-1 rounded text-xs font-bold flex items-center gap-1.5 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-error"></span> Banned
                          </span>
                        ) : (
                          <span className="text-success bg-success/10 border border-success/20 px-2 py-1 rounded text-xs font-bold flex items-center gap-1.5 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-success"></span> Active
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {u.role !== 'ADMIN' && (
                          <button
                            onClick={() => toggleBanStatus(u.id, u.banned)}
                            disabled={actionLoading === u.id}
                            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors border ${
                              u.banned 
                                ? 'bg-white/5 border-white/10 text-textMain hover:bg-white/10' 
                                : 'bg-error/10 border-error/20 text-error hover:bg-error hover:text-white'
                            } disabled:opacity-50`}
                          >
                            {actionLoading === u.id ? 'Updating...' : u.banned ? 'Unban User' : 'Ban User'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-textMuted">No users found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
    </ProtectedRoute>
  );
}