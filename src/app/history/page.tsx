'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '../../components/ProtectedRoute';
import api from '../../lib/api';
import { useAuthStore } from '../../store/useAuthStore';
import { sanitizeText } from '../../lib/sanitize';

interface InterviewHistory {
  id: string;
  role: string;
  difficulty: string;
  status: string;
  createdAt: string;
  feedback?: {
    grade: string;
    scores?: any;
  };
}

export default function HistoryPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const [interviews, setInterviews] = useState<InterviewHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Frontend Filters & Pagination State
  const [roleFilter, setRoleFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchHistory = async () => {
      if (!user?.id) return;
      try {
        const res = await api.get(`/interview/user/${user.id}`);
        // Backend returns either { interviews: [...] } or just an array depending on implementation
        const data = res.data.interviews || res.data || [];
        setInterviews(data);
      } catch (err) {
        console.error('Failed to load history', err);
        setError('Could not load your interview history.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [user?.id]);

  // Derived Values for UI
  const uniqueRoles = ['All', ...Array.from(new Set(interviews.map(i => i.role)))];

  // Filtering Logic
  const filteredInterviews = interviews.filter((inv) => {
    const matchRole = roleFilter === 'All' || inv.role === roleFilter;
    const matchDiff = difficultyFilter === 'All' || inv.difficulty === difficultyFilter.toUpperCase();
    return matchRole && matchDiff;
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredInterviews.length / itemsPerPage);
  const currentInterviews = filteredInterviews.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getScore = (feedback: any) => {
    if (!feedback || !feedback.scores) return '-';
    return feedback.scores.total || '-';
  };

  const getGradeBadge = (grade: string | undefined) => {
    if (!grade) return <span className="text-textMuted bg-white/5 border-white/10 border px-2 py-0.5 rounded text-xs font-bold">-</span>;
    switch (grade) {
      case 'A': return <span className="bg-success/10 text-success border border-success/20 px-2 py-0.5 rounded text-xs font-bold">A</span>;
      case 'B': return <span className="bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded text-xs font-bold">B</span>;
      case 'C': return <span className="bg-amber-400/10 text-amber-400 border border-amber-400/20 px-2 py-0.5 rounded text-xs font-bold">C</span>;
      case 'D': return <span className="bg-error/10 text-error border border-error/20 px-2 py-0.5 rounded text-xs font-bold">D</span>;
      default: return <span className="text-textMuted bg-white/5 border-white/10 border px-2 py-0.5 rounded text-xs font-bold">{grade}</span>;
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background text-textMain pb-16">
        {/* Header */}
        <header className="h-16 border-b border-white/10 bg-surface flex items-center justify-between px-6 sticky top-0 z-20">
          <h1 className="font-bold text-lg tracking-tight">Interview History</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-sm font-medium text-textMuted hover:text-white transition-colors"
          >
            Back to Dashboard
          </button>
        </header>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold mb-1">Past Sessions</h2>
              <p className="text-sm text-textMuted">Review all your previous mock interviews and feedback reports.</p>
            </div>
            
            {/* Filters */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <select
                value={roleFilter}
                onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
                className="bg-surface border border-white/10 rounded-lg px-3 py-2 text-sm text-textMain outline-none focus:border-primary flex-1 sm:w-36"
              >
                {uniqueRoles.map(r => <option key={r} value={r}>{r === 'All' ? 'All Roles' : r}</option>)}
              </select>

              <select
                value={difficultyFilter}
                onChange={(e) => { setDifficultyFilter(e.target.value); setCurrentPage(1); }}
                className="bg-surface border border-white/10 rounded-lg px-3 py-2 text-sm text-textMain outline-none focus:border-primary flex-1 sm:w-36"
              >
                <option value="All">All Difficulties</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-surface border border-white/10 rounded-2xl overflow-hidden shadow-sm">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-textMuted text-sm">Loading history...</p>
              </div>
            ) : error ? (
              <div className="text-center py-20 text-error">
                {error}
              </div>
            ) : filteredInterviews.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 text-textMuted">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002 2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                </div>
                <h3 className="text-lg font-semibold mb-1">No interviews found</h3>
                <p className="text-textMuted text-sm">Try adjusting your filters or start a new interview.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-white/[0.02] border-b border-white/5 text-textMuted">
                      <tr>
                        <th className="px-6 py-4 font-semibold tracking-wider">Role & Difficulty</th>
                        <th className="px-6 py-4 font-semibold tracking-wider">Date</th>
                        <th className="px-6 py-4 font-semibold tracking-wider">Status</th>
                        <th className="px-6 py-4 font-semibold tracking-wider">Score</th>
                        <th className="px-6 py-4 font-semibold tracking-wider">Grade</th>
                        <th className="px-6 py-4 font-semibold tracking-wider text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {currentInterviews.map((inv) => (
                        <tr key={inv.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-6 py-4">
                            <p className="font-medium text-textMain">{sanitizeText(inv.role)}</p>
                            <p className="text-xs text-textMuted capitalize mt-0.5">{inv.difficulty?.toLowerCase() || '-'}</p>
                          </td>
                          <td className="px-6 py-4 text-textMuted">
                            {new Date(inv.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric', month: 'short', year: 'numeric'
                            })}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              inv.status === 'COMPLETED' ? 'text-success' : 'text-amber-400'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${inv.status === 'COMPLETED' ? 'bg-success' : 'bg-amber-400'}`}></span>
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-semibold text-textMain">
                            {getScore(inv.feedback)}
                          </td>
                          <td className="px-6 py-4">
                            {getGradeBadge(inv.feedback?.grade)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {inv.status === 'COMPLETED' ? (
                              <button
                                onClick={() => router.push(`/interview/${inv.id}/feedback`)}
                                className="text-xs font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white px-3 py-1.5 rounded-lg transition-colors"
                              >
                                View Report
                              </button>
                            ) : (
                              <button
                                onClick={() => router.push(`/interview/${inv.id}`)}
                                className="text-xs font-medium bg-amber-400/10 text-amber-400 border border-amber-400/20 hover:bg-amber-400 hover:text-gray-900 px-3 py-1.5 rounded-lg transition-colors"
                              >
                                Resume
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-6 py-4 border-t border-white/5 bg-white/[0.01]">
                    <p className="text-xs text-textMuted">
                      Showing <span className="font-semibold text-textMain">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="font-semibold text-textMain">{Math.min(currentPage * itemsPerPage, filteredInterviews.length)}</span> of <span className="font-semibold text-textMain">{filteredInterviews.length}</span> entries
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-1.5 rounded-md border border-white/10 text-sm font-medium hover:bg-white/5 disabled:opacity-30 transition-colors"
                      >
                        Prev
                      </button>
                      <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1.5 rounded-md border border-white/10 text-sm font-medium hover:bg-white/5 disabled:opacity-30 transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}