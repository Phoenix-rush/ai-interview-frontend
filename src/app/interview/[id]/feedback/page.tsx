'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import api from '../../../../lib/api';

interface FeedbackData {
  grade: string;
  scores: {
    communication: number;
    technical: number;
    problemSolving: number;
    confidence: number;
    timeManagement: number;
  };
  strengths: string[];
  weaknesses: string[];
  suggestions: {
    communication: string;
    technical: string;
    problemSolving: string;
  };
  // NAYA: Questions array for the accordion
  questions?: {
    question: string;
    answer: string;
    feedback: string;
    score: number;
  }[];
}

export default function FeedbackPage() {
  const params = useParams();
  const router = useRouter();
  const interviewId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [error, setError] = useState('');

  // Guard against setting state after unmount (e.g. user navigates away mid-poll)
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let attempts = 0;
    let timeoutId: ReturnType<typeof setTimeout>;

    const fetchFeedback = async () => {
      try {
        // Correct backend route: GET /api/v1/feedback/status/:interviewId
        // Returns { status: 'READY', feedback } or { status: 'PROCESSING' }
        const res = await api.get(`/feedback/status/${interviewId}`);

        if (!isMountedRef.current) return;

        if (res.data?.status === 'READY' && res.data.feedback) {
          setFeedback(res.data.feedback);
          setLoading(false);
          return;
        }

        // Still processing — keep polling
        if (attempts < 20) {
          attempts++;
          timeoutId = setTimeout(fetchFeedback, 3000);
        } else {
          setError('Feedback generation timed out. Please try refreshing.');
          setLoading(false);
        }
      } catch (err: any) {
        if (!isMountedRef.current) return;
        setError('Failed to load feedback. It might still be generating.');
        setLoading(false);
      }
    };

    fetchFeedback();

    return () => clearTimeout(timeoutId);
  }, [interviewId]);

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-background flex flex-col items-center justify-center text-textMain">
          <div className="relative w-24 h-24 mb-6">
            <div className="absolute inset-0 border-4 border-white/10 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-primary font-bold text-sm">AI</span>
            </div>
          </div>
          <h2 className="text-xl font-bold tracking-tight">Analyzing your performance...</h2>
          <p className="text-textMuted text-sm mt-2">Our AI is evaluating your transcript and code.</p>
        </div>
      </ProtectedRoute>
    );
  }

  if (error || !feedback) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-background flex flex-col items-center justify-center text-textMain">
          <div className="bg-error/10 border border-error/20 p-6 rounded-xl max-w-md text-center">
            <h2 className="text-error font-bold text-lg mb-2">Oops!</h2>
            <p className="text-sm text-textMuted">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 bg-surfaceHover border border-white/10 px-4 py-2 rounded-lg text-sm transition-colors hover:border-white/30"
            >
              Retry
            </button>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  // Format data for Recharts Radar
  const chartData = [
    { subject: 'Communication', A: feedback.scores.communication, fullMark: 20 },
    { subject: 'Technical', A: feedback.scores.technical, fullMark: 30 },
    { subject: 'Problem Solving', A: feedback.scores.problemSolving, fullMark: 30 },
    { subject: 'Confidence', A: feedback.scores.confidence, fullMark: 10 },
    { subject: 'Time Mgmt', A: feedback.scores.timeManagement, fullMark: 10 },
  ];

  const totalScore =
    feedback.scores.communication +
    feedback.scores.technical +
    feedback.scores.problemSolving +
    feedback.scores.confidence +
    feedback.scores.timeManagement;

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background text-textMain overflow-y-auto pb-16">
        {/* Header */}
        <header className="h-16 border-b border-white/10 bg-surface flex items-center justify-between px-6 sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <h1 className="font-bold text-lg tracking-tight">Detailed AI Feedback</h1>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-sm font-medium text-textMuted hover:text-white transition-colors"
          >
            Back to Dashboard
          </button>
        </header>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Grade & Chart */}
            <div className="lg:col-span-1 flex flex-col gap-6">
              {/* Grade Card */}
              <div className="bg-surface border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
                <p className="text-textMuted text-sm font-semibold uppercase tracking-wider mb-2">Overall Grade</p>
                <div className="text-7xl font-extrabold bg-gradient-to-br from-white to-textMuted bg-clip-text text-transparent drop-shadow-sm">
                  {feedback.grade}
                </div>
                <p className="mt-3 text-2xl font-bold text-primary">
                  {totalScore} <span className="text-textMuted text-lg">/ 100</span>
                </p>
              </div>

              {/* Radar Chart Card */}
              <div className="bg-surface border border-white/10 rounded-2xl p-4 flex flex-col h-[350px]">
                <p className="text-textMuted text-sm font-semibold uppercase tracking-wider ml-2 mb-2">Skill Radar</p>
                <div className="flex-1 w-full relative -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
                      <PolarGrid stroke="rgba(255,255,255,0.1)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#A1A1AA', fontSize: 11 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 'dataMax']} tick={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1E1E1E', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}
                        itemStyle={{ color: '#6366F1' }}
                      />
                      <Radar name="Score" dataKey="A" stroke="#6366F1" fill="#6366F1" fillOpacity={0.4} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Right Column: Text Feedback */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              {/* Strengths */}
              <div className="bg-surface border border-white/10 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-success mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Strengths
                </h3>
                <ul className="space-y-3">
                  {feedback.strengths.map((item, i) => (
                    <li key={i} className="flex gap-3 text-sm text-textMain/90 bg-background/50 p-3 rounded-lg border border-white/5">
                      <span className="text-success mt-0.5">•</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Weaknesses */}
              <div className="bg-surface border border-white/10 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-error mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                  Areas for Improvement
                </h3>
                <ul className="space-y-3">
                  {feedback.weaknesses.map((item, i) => (
                    <li key={i} className="flex gap-3 text-sm text-textMain/90 bg-background/50 p-3 rounded-lg border border-white/5">
                      <span className="text-error mt-0.5">•</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Suggestions */}
              <div className="bg-surface border border-white/10 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-amber-400 mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Actionable Suggestions
                </h3>
                <ul className="space-y-3">
                  {Object.entries(feedback.suggestions).map(([key, value]) => (
                    <li key={key} className="flex gap-3 text-sm text-textMain/90 bg-background/50 p-3 rounded-lg border border-white/5">
                      <span className="text-amber-400 mt-0.5">→</span>
                      <span>
                        <strong className="capitalize text-textMain">{key.replace(/([A-Z])/g, ' $1')}:</strong> {value}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* --- NAYA: Detailed Transcript Accordion --- */}
          {feedback.questions && feedback.questions.length > 0 && (
            <div className="mt-12">
              <h3 className="text-xl font-bold text-white mb-6">Detailed Transcript</h3>
              <div className="space-y-4">
                {feedback.questions.map((q, index) => (
                  <details 
                    key={index} 
                    className="group bg-surface border border-white/10 rounded-xl overflow-hidden [&_summary::-webkit-details-marker]:hidden"
                  >
                    {/* Accordion Header */}
                    <summary className="p-5 cursor-pointer flex items-center justify-between hover:bg-white/5 transition-colors list-none">
                      <div className="flex items-center gap-4">
                        <span className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm">
                          Q{index + 1}
                        </span>
                        <span className="font-medium text-textMain line-clamp-1">{q.question}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`text-sm font-bold px-2 py-1 rounded ${
                          q.score >= 8 ? 'text-success bg-success/10' : 
                          q.score >= 5 ? 'text-amber-400 bg-amber-400/10' : 
                          'text-error bg-error/10'
                        }`}>
                          {q.score}/10
                        </span>
                        {/* Arrow Icon */}
                        <svg className="w-5 h-5 text-textMuted transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                      </div>
                    </summary>

                    {/* Accordion Body */}
                    <div className="p-5 border-t border-white/10 bg-black/20 text-sm">
                      <div className="mb-4">
                        <p className="text-textMuted font-semibold mb-1 text-xs uppercase tracking-wider">Your Answer</p>
                        <p className="text-textMain leading-relaxed">{q.answer || "No answer recorded."}</p>
                      </div>
                      
                      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                        <p className="text-primary font-semibold mb-1 text-xs uppercase tracking-wider">AI Feedback</p>
                        <p className="text-textMain leading-relaxed">{q.feedback}</p>
                      </div>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          )}
          {/* --- ACCORDION END --- */}

        </div>
      </div>
    </ProtectedRoute>
  );
}