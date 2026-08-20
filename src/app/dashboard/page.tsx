'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as LineTooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar 
} from 'recharts';
import ProtectedRoute from '../../components/ProtectedRoute';
import api from '../../lib/api';
import { useAuthStore } from '../../store/useAuthStore';
import { sanitizeText } from '../../lib/sanitize';

// --- Matches actual backend response ---
interface RecentHistoryItem {
  id: string;
  role: string;
  difficulty: string;
  date: string;
  totalScore: number;
  grade: string;
}

interface DashboardResponse {
  stats: {
    totalInterviews: number;
    averageScore: string;
    currentStreak: number;
  };
  recentHistory: RecentHistoryItem[];
  categoryAverages?: { subject: string; A: number; fullMark: number }[]; 
}

const gradeColor = (grade: string) => {
  switch (grade) {
    case 'A': return 'text-success bg-success/10 border-success/20';
    case 'B': return 'text-primary bg-primary/10 border-primary/20';
    case 'C': return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
    case 'D': return 'text-error bg-error/10 border-error/20';
    default: return 'text-textMuted bg-white/5 border-white/10';
  }
};

export default function DashboardPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const [hydrated, setHydrated] = useState(false);

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // NAYA STATE: Button click pe loading dikhane ke liye
  const [isCheckingResume, setIsCheckingResume] = useState(false);

  // Zustand store hydrate hone ka wait karo (localStorage se data load hota hai)
  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return; // hydrate hone tak rukko

    const fetchDashboard = async () => {
      if (!user?.id) {
        setError('User not found. Please log in again.');
        setLoading(false);
        return;
      }
      try {
        const res = await api.get(`/dashboard/${user.id}`);
        setData(res.data);
      } catch (err) {
        console.error('Failed to load dashboard', err);
        setError('Could not load your dashboard right now.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [user?.id, hydrated]);

  // --- Smart Click Handler: Resume check karke redirect karega ---
  const handleNewInterviewClick = async () => {
    if (!user?.id) return;
    setIsCheckingResume(true);
    try {
      // Backend se resume check karo
      await api.get(`/resume/${user.id}`);
      // Agar error nahi aaya, matlab resume hai, direct setup pe bhejo
      router.push('/interview/setup');
    } catch (err: any) {
      // Agar 404 aaya (ya koi error), toh samajh lo resume nahi hai, upload page pe bhejo
      router.push('/resume');
    } finally {
      setIsCheckingResume(false);
    }
  };

  // Score trend derived from recentHistory (oldest → newest)
  const trendData = data
    ? [...data.recentHistory]
        .reverse()
        .map((item) => ({
          label: new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          score: item.totalScore,
        }))
    : [];

  const totalInterviews = data?.stats.totalInterviews ?? 0;
  
  // Calculate highest score dynamically from history
  const highestScore = data?.recentHistory.length 
    ? Math.max(...data.recentHistory.map(h => h.totalScore)) 
    : 0;

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background text-textMain">
        
        {/* --- PERFECT HEADER START --- */}
        <header className="h-16 border-b border-white/10 bg-surface flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20">
          <h1 className="font-bold text-lg tracking-tight">Dashboard</h1>
          
          <div className="flex items-center gap-3">
            
            {/* History Button (Clock Icon) */}
            <button
              onClick={() => router.push('/history')}
              className="text-textMuted hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors flex"
              title="Interview History"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </button>

            {/* Settings Button (Gear Icon) */}
            <button
              onClick={() => router.push('/settings')}
              className="text-textMuted hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
              title="Account Settings"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </button>

            {/* Separator */}
            <div className="w-px h-6 bg-white/10 hidden sm:block mx-1"></div>

            {/* Manage Resume Button */}
            <button
              onClick={() => router.push('/resume')}
              className="bg-surfaceHover hover:bg-white/10 text-textMain sm:text-sm font-semibold p-2 sm:px-4 sm:py-2 rounded-lg border border-white/10 transition-colors flex items-center gap-2"
              title="Update your resume to refresh AI skills"
            >
              <svg className="w-5 h-5 sm:w-4 sm:h-4 text-textMuted sm:text-textMuted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              <span className="hidden sm:inline">Manage Resume</span>
            </button>

            {/* New Interview Button */}
            <button
              onClick={handleNewInterviewClick}
              disabled={isCheckingResume}
              className="bg-primary hover:bg-primaryHover text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shadow-lg shadow-primary/25 flex items-center gap-2 disabled:opacity-70"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
              {isCheckingResume ? 'Loading...' : 'New Interview'}
            </button>

          </div>
        </header>
        {/* --- PERFECT HEADER END --- */}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          {loading && <DashboardSkeleton />}

          {!loading && error && (
            <div className="bg-error/10 border border-error/20 p-6 rounded-xl text-center max-w-md mx-auto mt-12">
              <p className="text-error font-semibold mb-1">Something went wrong</p>
              <p className="text-sm text-textMuted">{error}</p>
            </div>
          )}

          {!loading && !error && data && totalInterviews === 0 && (
            <EmptyState onStart={handleNewInterviewClick} isChecking={isCheckingResume} />
          )}

          {!loading && !error && data && totalInterviews > 0 && (
            <>
              {/* Metric Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <MetricCard
                  label="Total Interviews"
                  value={data.stats.totalInterviews.toString()}
                  icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
                />
                <MetricCard
                  label="Average Score"
                  value={`${data.stats.averageScore}/100`}
                  icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>}
                  accent="text-primary"
                />
                <MetricCard
                  label="Highest Score"
                  value={highestScore.toString()}
                  icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143z" /></svg>}
                  accent="text-success"
                />
                <MetricCard
                  label="Current Streak"
                  value={`${data.stats.currentStreak} day${data.stats.currentStreak === 1 ? '' : 's'}`}
                  icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" /></svg>}
                  accent="text-amber-400"
                />
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                
                {/* Score Trend Line Chart */}
                <div className="bg-surface border border-white/10 rounded-2xl p-5 sm:p-6 h-[320px] flex flex-col">
                  <h3 className="text-sm font-semibold text-textMuted uppercase tracking-wider mb-4">Performance Trend</h3>
                  {trendData.length > 1 ? (
                    <div className="flex-1 w-full relative -ml-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                          <XAxis dataKey="label" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} padding={{ left: 10, right: 10 }} />
                          <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
                          <LineTooltip contentStyle={{ backgroundColor: '#1E1E1E', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }} labelStyle={{ color: '#F3F4F6' }} />
                          <Line type="monotone" dataKey="score" stroke="#6366F1" strokeWidth={3} dot={{ r: 4, fill: '#1E1E1E', stroke: '#6366F1', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#6366F1' }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-textMuted text-sm">
                      Complete more interviews to see your trend
                    </div>
                  )}
                </div>

                {/* Overall Skills Radar Chart */}
                <div className="bg-surface border border-white/10 rounded-2xl p-5 sm:p-6 h-[320px] flex flex-col">
                  <h3 className="text-sm font-semibold text-textMuted uppercase tracking-wider mb-2">Average Skill Distribution</h3>
                  {data.categoryAverages && data.categoryAverages.length > 0 ? (
                    <div className="flex-1 w-full relative -ml-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data.categoryAverages}>
                          <PolarGrid stroke="rgba(255,255,255,0.1)" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: '#A1A1AA', fontSize: 11 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 'dataMax']} tick={false} axisLine={false} />
                          <LineTooltip contentStyle={{ backgroundColor: '#1E1E1E', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }} itemStyle={{ color: '#10B981' }} />
                          <Radar name="Avg Score" dataKey="A" stroke="#10B981" fill="#10B981" fillOpacity={0.3} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-textMuted text-sm">
                      Detailed skills breakdown unavailable yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Interviews Table */}
              <div className="bg-surface border border-white/10 rounded-2xl overflow-hidden">
                <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/10">
                  <p className="text-sm font-semibold text-textMuted uppercase tracking-wider">Recent Interviews</p>
                </div>

                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-textMuted border-b border-white/5 bg-white/[0.02]">
                        <th className="px-6 py-3 font-medium">Role</th>
                        <th className="px-6 py-3 font-medium">Difficulty</th>
                        <th className="px-6 py-3 font-medium">Score</th>
                        <th className="px-6 py-3 font-medium">Grade</th>
                        <th className="px-6 py-3 font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentHistory.map((iv) => (
                        <tr
                          key={iv.id}
                          onClick={() => router.push(`/interview/${iv.id}/feedback`)}
                          className="border-b border-white/5 last:border-0 hover:bg-white/5 cursor-pointer transition-colors"
                        >
                          <td className="px-6 py-4 font-medium">{sanitizeText(iv.role)}</td>
                          <td className="px-6 py-4 text-textMuted capitalize">{iv.difficulty?.toLowerCase()}</td>
                          <td className="px-6 py-4 font-semibold text-textMain">{iv.totalScore}/100</td>
                          <td className="px-6 py-4">
                            <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold border ${gradeColor(iv.grade)}`}>
                              {iv.grade}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-textMuted">
                            {new Date(iv.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile view for table */}
                <div className="sm:hidden divide-y divide-white/5">
                  {data.recentHistory.map((iv) => (
                    <button
                      key={iv.id}
                      onClick={() => router.push(`/interview/${iv.id}/feedback`)}
                      className="w-full text-left px-4 py-4 hover:bg-white/5 transition-colors flex items-center justify-between"
                    >
                      <div>
                        <p className="font-medium text-sm">{sanitizeText(iv.role)}</p>
                        <p className="text-xs text-textMuted capitalize mt-0.5">
                          {iv.difficulty?.toLowerCase()} · {new Date(iv.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-textMain">{iv.totalScore}</span>
                        <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold border ${gradeColor(iv.grade)}`}>
                          {iv.grade}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

function MetricCard({ label, value, icon, accent = 'text-textMain' }: { label: string; value: string; icon: React.ReactNode; accent?: string }) {
  return (
    <div className="bg-surface border border-white/10 rounded-2xl p-4 sm:p-5 relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className={`w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center mb-3 ${accent}`}>
        {icon}
      </div>
      <p className={`text-xl sm:text-3xl font-bold ${accent}`}>{value}</p>
      <p className="text-xs font-semibold text-textMuted mt-1 uppercase tracking-wider">{label}</p>
    </div>
  );
}

function EmptyState({ onStart, isChecking }: { onStart: () => void, isChecking: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-24">
      <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mb-5">
        <svg className="w-7 h-7 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      </div>
      <h2 className="text-xl font-bold mb-2">No interviews yet</h2>
      <p className="text-textMuted text-sm max-w-sm mb-6">
        Take your first AI mock interview to start tracking your progress here.
      </p>
      <button
        onClick={onStart}
        disabled={isChecking}
        className="bg-primary hover:bg-primaryHover text-white font-semibold px-6 py-3 rounded-xl transition-all shadow-lg shadow-primary/25 disabled:opacity-70"
      >
        {isChecking ? 'Loading...' : 'Start Your First Interview'}
      </button>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-surface border border-white/10 rounded-2xl p-5 h-[116px]" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-surface border border-white/10 rounded-2xl h-[320px]" />
        <div className="bg-surface border border-white/10 rounded-2xl h-[320px]" />
      </div>
      <div className="bg-surface border border-white/10 rounded-2xl h-[240px]" />
    </div>
  );
}