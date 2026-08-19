'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '../../../components/ProtectedRoute';
import api from '../../../lib/api';
import { sanitizeText } from '../../../lib/sanitize';

const DIFFICULTIES = [
  { value: 'EASY', label: 'Easy', sub: 'Intern / Fresher', icon: '🌱' },
  { value: 'MEDIUM', label: 'Medium', sub: 'Mid-Level', icon: '⚡' },
  { value: 'HARD', label: 'Hard', sub: 'Senior / Lead', icon: '🔥' },
];

const DURATIONS = [
  { value: '15', label: '15 min', sub: 'Quick prep' },
  { value: '30', label: '30 min', sub: 'Standard' },
  { value: '45', label: '45 min', sub: 'Deep dive' },
];

const TYPE_STYLES: Record<string, { color: string; dot: string }> = {
  conceptual: { color: 'text-blue-400', dot: 'bg-blue-400' },
  coding: { color: 'text-emerald-400', dot: 'bg-emerald-400' },
  behavioral: { color: 'text-amber-400', dot: 'bg-amber-400' },
  'system design': { color: 'text-violet-400', dot: 'bg-violet-400' },
};

export default function InterviewSetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    role: '',
    difficulty: 'MEDIUM',
    duration: '30',
  });

  const [interviewData, setInterviewData] = useState<any>(null);

  const generateInterview = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await api.post('/interview/create', formData);
      setInterviewData(res.data.interview);
      setStep(2);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to generate interview. Is your resume uploaded?');
    } finally {
      setLoading(false);
    }
  };

  const startInterview = () => {
    if (interviewData?.id) {
      router.push(`/interview/${interviewData.id}`);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen p-4 sm:p-8 flex items-center justify-center relative overflow-hidden">
        {/* Ambient glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 blur-[150px] rounded-full pointer-events-none" />

        <div className="w-full max-w-3xl bg-surface border border-white/[0.08] p-6 sm:p-10 rounded-2xl shadow-2xl relative z-10">

          {/* Progress Indicator */}
          <div className="flex items-center justify-center mb-8 sm:mb-10 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => step === 2 && setStep(1)}
              className={`flex items-center gap-2 ${step >= 1 ? 'text-primary' : 'text-textMuted'} ${step === 2 ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= 1 ? 'bg-primary/20 border border-primary/50' : 'bg-surfaceHover border border-white/10'}`}>
                {step > 1 ? '✓' : '1'}
              </div>
              <span className="font-medium text-sm hidden sm:block">Configuration</span>
            </button>
            <div className={`w-12 sm:w-16 h-px transition-all ${step >= 2 ? 'bg-primary/50' : 'bg-white/10'}`}></div>
            <div className={`flex items-center gap-2 ${step >= 2 ? 'text-primary' : 'text-textMuted'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= 2 ? 'bg-primary/20 border border-primary/50' : 'bg-surfaceHover border border-white/10'}`}>2</div>
              <span className="font-medium text-sm hidden sm:block">Preview Questions</span>
            </div>
          </div>

          {error && (
            <div className="bg-error/10 border border-error/50 text-error p-4 rounded-xl mb-6 text-sm flex items-center gap-3">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="animate-fade-in-up">
              <div className="text-center mb-8">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">Configure Your Interview</h1>
                <p className="text-textMuted text-sm sm:text-base">Tailor the AI interviewer to your target job.</p>
              </div>

              <form onSubmit={generateInterview} className="space-y-7">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-textMuted block">Target Role</label>
                  <input
                    type="text"
                    required
                    className="w-full p-3.5 rounded-xl bg-background border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-textMain"
                    placeholder="e.g. Frontend Developer, Data Scientist..."
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  />
                </div>

                {/* Difficulty — card selector */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-textMuted block">Difficulty Level</label>
                  <div className="grid grid-cols-3 gap-3">
                    {DIFFICULTIES.map((d) => (
                      <button
                        type="button"
                        key={d.value}
                        onClick={() => setFormData({ ...formData, difficulty: d.value })}
                        className={`p-3 sm:p-4 rounded-xl border text-center transition-all ${
                          formData.difficulty === d.value
                            ? 'border-primary bg-primary/10 shadow-md shadow-primary/10'
                            : 'border-white/10 bg-background hover:border-white/20'
                        }`}
                      >
                        <div className="text-xl mb-1">{d.icon}</div>
                        <div className="text-sm font-semibold text-textMain">{d.label}</div>
                        <div className="text-[11px] text-textMuted hidden sm:block">{d.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration — card selector */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-textMuted block">Duration</label>
                  <div className="grid grid-cols-3 gap-3">
                    {DURATIONS.map((d) => (
                      <button
                        type="button"
                        key={d.value}
                        onClick={() => setFormData({ ...formData, duration: d.value })}
                        className={`p-3 sm:p-4 rounded-xl border text-center transition-all ${
                          formData.duration === d.value
                            ? 'border-primary bg-primary/10 shadow-md shadow-primary/10'
                            : 'border-white/10 bg-background hover:border-white/20'
                        }`}
                      >
                        <div className="text-sm font-semibold text-textMain">{d.label}</div>
                        <div className="text-[11px] text-textMuted hidden sm:block">{d.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-primaryHover text-white font-semibold py-4 rounded-xl transition-all shadow-lg shadow-primary/25 disabled:opacity-70 mt-4 flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                      </svg>
                      Generating Questions with AI...
                    </>
                  ) : (
                    'Generate Interview'
                  )}
                </button>
              </form>
            </div>
          )}

          {step === 2 && interviewData && (
            <div className="animate-fade-in-up">
              <div className="text-center mb-8">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">Review Questions</h1>
                <p className="text-textMuted text-sm sm:text-base">
                  AI prepared{' '}
                  <span className="text-primary font-semibold">{interviewData.questions.length} questions</span>{' '}
                  based on your resume and target role.
                </p>
              </div>

              <div className="space-y-3 mb-8 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {interviewData.questions.map((q: any, idx: number) => {
                  const typeStyle = TYPE_STYLES[q.type?.toLowerCase()] || { color: 'text-textMuted', dot: 'bg-textMuted' };
                  return (
                    <div
                      key={q.id}
                      style={{ animationDelay: `${idx * 60}ms` }}
                      className="bg-background border border-white/5 p-4 rounded-xl hover:border-white/10 transition-colors animate-fade-in-up opacity-0"
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-primary font-bold mt-0.5 text-sm">Q{idx + 1}</span>
                        <div className="flex-1">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 bg-surfaceHover ${typeStyle.color} text-xs rounded-md mb-2 border border-white/5 uppercase tracking-wider font-medium`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${typeStyle.dot}`}></span>
                            {q.type}
                          </span>
                          <p className="text-textMain text-sm leading-relaxed">{sanitizeText(q.question)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <button
                  onClick={() => generateInterview()}
                  disabled={loading}
                  className="flex-1 bg-surfaceHover hover:bg-white/5 text-textMain font-medium py-3.5 rounded-xl transition-all border border-white/10 flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                      Regenerate
                    </>
                  )}
                </button>

                <button
                  onClick={startInterview}
                  className="flex-[2] bg-success hover:bg-emerald-500 text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-success/25 flex justify-center items-center gap-2"
                >
                  Confirm & Start Interview
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}