'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ProtectedRoute from '../../../components/ProtectedRoute';
import Editor from '@monaco-editor/react';
import api from '../../../lib/api';
import { sanitizeText } from '../../../lib/sanitize';

// --- Language-specific boilerplate templates ---
const LANGUAGE_TEMPLATES: Record<string, string> = {
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, AI Interviewer!" << endl;\n    return 0;\n}\n`,
  python: `def main():\n    print("Hello, AI Interviewer!")\n\nif __name__ == "__main__":\n    main()\n`,
  javascript: `function main() {\n    console.log("Hello, AI Interviewer!");\n}\n\nmain();\n`,
  java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, AI Interviewer!");\n    }\n}\n`,
};

// --- Language ID mapping for Judge0 ---
const LANGUAGE_ID_MAP: Record<string, number> = {
  cpp: 54,
  python: 71,
  javascript: 63,
  java: 62,
};

interface ExecutionResult {
  state: 'idle' | 'running' | 'success' | 'error' | 'compile_error' | 'timeout' | 'system_error';
  statusText?: string;
  stdout?: string;
  stderr?: string;
  compileOutput?: string;
  systemMessage?: string;
  time?: number;
}

interface InterviewQuestion {
  id: string;
  question: string;
  type: string;
  order: number;
}

export default function InterviewRoomPage() {
  const params = useParams();
  const router = useRouter();
  const interviewId = params.id as string;

  const [activeTab, setActiveTab] = useState<'prompt' | 'code'>('code');
  const [timeLeft, setTimeLeft] = useState(1800);
  const [isEnding, setIsEnding] = useState(false);

  const [language, setLanguage] = useState('cpp');
  const [code, setCode] = useState(LANGUAGE_TEMPLATES['cpp']);
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [result, setResult] = useState<ExecutionResult>({ state: 'idle' });

  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isSavingAnswer, setIsSavingAnswer] = useState(false);

  // --- Real interview questions, fetched from backend ---
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answeredQuestionIds, setAnsweredQuestionIds] = useState<Set<string>>(new Set());

  const currentQuestion = questions[currentQuestionIndex];

  const recognitionRef = useRef<any>(null);
  const recordingStartRef = useRef<number>(0);

  // --- Fetch the interview + its questions on mount ---
  useEffect(() => {
    const fetchInterview = async () => {
      try {
        const res = await api.get(`/interview/${interviewId}`);
        const interview = res.data.interview;
        const fetchedQuestions: InterviewQuestion[] = interview.questions || [];
        setQuestions(fetchedQuestions);
        
        // Set timer from the interview's actual duration (stored in minutes)
        if (interview.duration) {
          setTimeLeft(interview.duration * 60);
        }
      } catch (err) {
        console.error('Failed to fetch interview questions', err);
      } finally {
        setQuestionsLoading(false);
      }
    };
    fetchInterview();
  }, [interviewId]);

  const isRecordingRef = useRef(false);
  const accumulatedTranscriptRef = useRef('');

  // --- Voice setup ---
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-IN';

        recognition.onresult = (event: any) => {
          let interimTranscript = '';
          let finalChunk = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const text = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalChunk += text + ' ';
            } else {
              interimTranscript += text;
            }
          }

          // Accumulate final results
          if (finalChunk) {
            accumulatedTranscriptRef.current += finalChunk;
          }

          // Show accumulated + current interim
          setTranscript(accumulatedTranscriptRef.current + interimTranscript);
        };

        recognition.onerror = (event: any) => {
          // Only stop on fatal errors, ignore 'no-speech' and 'aborted'
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            isRecordingRef.current = false;
            setIsRecording(false);
          }
        };

        // Auto-restart when Chrome kills it due to silence
        recognition.onend = () => {
          if (isRecordingRef.current) {
            // User hasn't pressed stop — Chrome auto-stopped due to silence, restart it
            setTimeout(() => {
              try {
                if (isRecordingRef.current) {
                  recognition.start();
                }
              } catch (e) {
                console.error('Failed to restart speech recognition', e);
              }
            }, 250); // 250ms delay to prevent InvalidStateError
          } else {
            setIsRecording(false);
          }
        };

        recognitionRef.current = recognition;
      } else {
        console.warn('Speech recognition is not supported in this browser. Please use Chrome.');
      }
    }
  }, []);

  // --- Cleanup mic/speech on unmount (page leave) ---
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {}
      window.speechSynthesis?.cancel();
    };
  }, []);

  // --- Auto-speak the question whenever it changes ---
  useEffect(() => {
    if (currentQuestion) {
      speakQuestion();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?.id]);

  // --- Timer countdown ---
  useEffect(() => {
    const timer = setInterval(() => setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- Auto-end interview when timer hits 0 ---
  useEffect(() => {
    if (timeLeft === 0 && !isEnding) {
      endInterview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const timerUrgency =
    timeLeft > 300
      ? 'text-success bg-success/10 border-success/20'
      : timeLeft > 60
      ? 'text-amber-400 bg-amber-400/10 border-amber-400/20'
      : 'text-error bg-error/10 border-error/20 animate-pulse';

  const speakQuestion = () => {
    if (!currentQuestion) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(currentQuestion.question);
      utterance.rate = 0.95;
      utterance.onstart = () => setIsAiSpeaking(true);
      utterance.onend = () => setIsAiSpeaking(false);
      utterance.onerror = () => setIsAiSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  // --- Save the current transcript against the current question ---
  const saveAnswer = async (finalTranscript: string, skipped: boolean) => {
    if (!currentQuestion) return;

    const durationSeconds = recordingStartRef.current
      ? Math.max(1, Math.round((Date.now() - recordingStartRef.current) / 1000))
      : 0;

    setIsSavingAnswer(true);
    try {
      await api.post('/answers', {
        interviewId,
        questionId: currentQuestion.id,
        transcript: finalTranscript,
        duration: durationSeconds,
        skipped,
      });
      setAnsweredQuestionIds((prev) => new Set(prev).add(currentQuestion.id));
    } catch (err) {
      console.error('Failed to save answer', err);
    } finally {
      setIsSavingAnswer(false);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      isRecordingRef.current = false; // Mark intentional stop
      recognitionRef.current?.stop();
      setIsRecording(false);
      saveAnswer(transcript, false);
    } else {
      setTranscript('');
      accumulatedTranscriptRef.current = ''; // Reset accumulation
      window.speechSynthesis.cancel();
      setIsAiSpeaking(false);
      try {
        isRecordingRef.current = true; // Mark intentional start
        recognitionRef.current?.start();
        recordingStartRef.current = Date.now();
        setIsRecording(true);
      } catch {}
    }
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      isRecordingRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsRecording(false);
      setTranscript('');
      accumulatedTranscriptRef.current = '';
      setCurrentQuestionIndex((i) => i + 1);
    }
  };

  const handleSkipQuestion = async () => {
    isRecordingRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {}
    setIsRecording(false);
    await saveAnswer('', true);
    setTranscript('');
    accumulatedTranscriptRef.current = '';
    goToNextQuestion();
  };

  // --- End Interview ---
  const endInterview = async () => {
    if (isEnding) return;
    setIsEnding(true);
    isRecordingRef.current = false;

    try {
      recognitionRef.current?.stop();
    } catch {}
    window.speechSynthesis?.cancel();

    if (isRecording && currentQuestion) {
      await saveAnswer(transcript, false);
    }

    try {
      await api.patch(`/interview/${interviewId}/status`, { status: 'COMPLETED' });
      await api.post('/feedback/generate', { interviewId });
    } catch (err) {
      console.error('Failed to end interview or trigger feedback', err);
    }

    router.push(`/interview/${interviewId}/feedback`);
  };

  const handleEndClick = () => {
    const confirmed = window.confirm("End this interview now? You won't be able to resume it.");
    if (confirmed) endInterview();
  };

  // --- Language switch ---
  const handleLanguageChange = (newLang: string) => {
    const isCodeUntouched = code.trim() === LANGUAGE_TEMPLATES[language].trim();
    const shouldSwitch =
      isCodeUntouched ||
      window.confirm('Switching language will replace your current code with a new template. Continue?');

    if (shouldSwitch) {
      setLanguage(newLang);
      setCode(LANGUAGE_TEMPLATES[newLang]);
      setResult({ state: 'idle' });
    }
  };

  // --- Code execution ---
  const handleRunCode = async () => {
    if (!code.trim() || result.state === 'running') return;

    setTerminalOpen(true);
    setResult({ state: 'running' });

    try {
      const res = await api.post('/code/execute', {
        code: code,
        languageId: LANGUAGE_ID_MAP[language] || 63,
        interviewId: interviewId,
        questionId: currentQuestion?.id || 'unknown-question',
      });

      const token = res.data.token;
      if (!token) throw new Error('No execution token received.');

      let isDone = false;
      let attempts = 0;

      while (!isDone && attempts < 10) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        attempts++;

        const pollRes = await api.get(`/code/result/${token}`);
        const { status, stdout, stderr, compile_output, time, isCompleted } = pollRes.data;

        if (isCompleted) {
          isDone = true;

          // Check Compile Error
          if (compile_output || status?.includes('Compilation')) {
            setResult({ state: 'compile_error', statusText: 'Compile Error', compileOutput: compile_output || stderr });
          } 
          // Check TLE (Time Limit Exceeded or time > 5000ms)
          else if (status?.includes('Time Limit') || (time && time > 5000)) {
            setResult({ state: 'timeout', statusText: 'Time Limit Exceeded', time });
          } 
          // Check Runtime Error / Stderr
          else if (stderr) {
            setResult({ state: 'error', statusText: status || 'Runtime Error', stderr });
          } 
          // Accepted
          else if (stdout) {
            setResult({ state: 'success', statusText: status || 'Accepted', stdout, time });
          } else {
            setResult({ state: 'success', statusText: status || 'Done', stdout: 'No output returned.', time });
          }
        }
      }

      if (!isDone) {
        setResult({ state: 'timeout', statusText: 'Execution timed out' });
      }
    } catch (err: any) {
      setResult({
        state: 'system_error',
        statusText: 'System Error',
        systemMessage: err.response?.data?.error || err.message,
      });
    }
  };

  const verdictBadge = () => {
    switch (result.state) {
      case 'running':
        return (
          <span className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Running
          </span>
        );
      case 'success':
        return (
          <span className="text-success text-xs font-semibold bg-success/10 border border-success/20 px-2 py-0.5 rounded-md">
            {result.statusText}
          </span>
        );
      case 'error':
      case 'compile_error':
      case 'timeout':
      case 'system_error':
        return (
          <span className="text-error text-xs font-semibold bg-error/10 border border-error/20 px-2 py-0.5 rounded-md">
            {result.statusText}
          </span>
        );
      default:
        return null;
    }
  };

  // --- Robust Terminal Output Renderer (CP Edge Cases) ---
  const renderExecutionOutput = () => {
    switch (result.state) {
      case 'idle':
        return <span className="text-textMuted">&gt; Waiting for execution...</span>;
      case 'running':
        return <span className="text-amber-400">&gt; Compiling and executing code...</span>;
      case 'success':
        return (
          <div className="text-success font-mono text-xs">
            <p className="font-bold mb-1">✅ {result.statusText || 'Accepted'}</p>
            <pre className="whitespace-pre-wrap text-textMain">{result.stdout}</pre>
            {result.time && <p className="text-[10px] text-success/70 mt-2">Runtime: {result.time}ms</p>}
          </div>
        );
      case 'compile_error':
        return (
          <div className="text-amber-400 font-mono text-xs">
            <p className="font-bold mb-1">❌ Compilation Error</p>
            <pre className="whitespace-pre-wrap text-amber-300">{result.compileOutput}</pre>
          </div>
        );
      case 'timeout':
        return (
          <div className="text-amber-400 font-mono text-xs">
            <p className="font-bold mb-1">⚠️ Time Limit Exceeded</p>
            <p>Your code took too long to execute or infinite loop detected. Try optimizing your approach ($O(N)$ or $O(\log N)$).</p>
          </div>
        );
      case 'error':
        return (
          <div className="text-error font-mono text-xs">
            <p className="font-bold mb-1">💥 Runtime Error</p>
            <pre className="whitespace-pre-wrap text-error/90">{result.stderr}</pre>
          </div>
        );
      case 'system_error':
        return (
          <div className="text-error font-mono text-xs">
            <p className="font-bold mb-1">⚡ System Error</p>
            <p>{result.systemMessage}</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <ProtectedRoute>
      <div className="h-screen flex flex-col bg-background overflow-hidden text-textMain">
        {/* Top Navbar */}
        <header className="h-16 border-b border-white/10 bg-surface flex items-center justify-between px-4 sm:px-6 flex-shrink-0 z-20 relative">
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary shadow-lg shadow-primary/20">
              <span className="font-bold text-sm">AI</span>
            </div>
            <h1 className="font-bold text-lg tracking-tight hidden sm:block">AI Interview Room</h1>
          </div>
          <div className="flex items-center gap-3 sm:gap-6">
            {questions.length > 0 && (
              <span className="text-xs font-medium text-textMuted hidden sm:block">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
            )}
            <div className={`flex items-center gap-2 font-mono font-medium px-3 py-1.5 rounded-lg border transition-colors ${timerUrgency}`}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {formatTime(timeLeft)}
            </div>
            <button
              onClick={handleEndClick}
              disabled={isEnding}
              className="bg-error hover:bg-red-600 text-white px-3 sm:px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {isEnding ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                'End'
              )}
            </button>
          </div>
        </header>

        {/* Mobile Tabs */}
        <div className="flex sm:hidden border-b border-white/10 bg-surface z-10">
          <button
            onClick={() => setActiveTab('prompt')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'prompt' ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-textMuted'
            }`}
          >
            AI & Prompt
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'code' ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-textMuted'
            }`}
          >
            Code Editor
          </button>
        </div>

        {/* Main Split Layout */}
        <div className="flex-1 flex flex-col sm:flex-row overflow-hidden relative">
          {/* Left Panel: AI & Question */}
          <div
            className={`w-full sm:w-[40%] xl:w-[35%] flex flex-col border-r border-white/10 bg-surfaceHover ${
              activeTab === 'prompt' ? 'block' : 'hidden sm:flex'
            }`}
          >
            <div className="h-44 sm:h-56 border-b border-white/10 flex flex-col items-center justify-center relative bg-background flex-shrink-0">
              <div
                className={`relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-surface border transition-all duration-300 flex items-center justify-center ${
                  isAiSpeaking ? 'border-primary shadow-[0_0_40px_rgba(99,102,241,0.4)] scale-105' : 'border-primary/30'
                }`}
              >
                <div className="flex gap-1 items-center h-7 sm:h-8">
                  <div className={`w-1.5 bg-primary rounded-full transition-all ${isAiSpeaking ? 'animate-bounce h-full' : 'h-1/3'}`} />
                  <div
                    className={`w-1.5 bg-primary rounded-full transition-all ${isAiSpeaking ? 'animate-bounce h-2/3' : 'h-1/3'}`}
                    style={{ animationDelay: '0.1s' }}
                  />
                  <div
                    className={`w-1.5 bg-primary rounded-full transition-all ${isAiSpeaking ? 'animate-bounce h-full' : 'h-1/3'}`}
                    style={{ animationDelay: '0.2s' }}
                  />
                </div>
              </div>
              <div className="mt-3 sm:mt-4 flex flex-col items-center gap-2 z-10">
                <p className="text-xs font-medium text-primary uppercase tracking-wider">
                  {isAiSpeaking ? 'AI is speaking...' : 'AI is listening...'}
                </p>
                {!isAiSpeaking && (
                  <button
                    onClick={speakQuestion}
                    className="text-[10px] bg-primary/20 hover:bg-primary/30 text-primary px-2.5 py-1 rounded-md border border-primary/20 transition-colors"
                  >
                    Replay Question
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 p-5 overflow-y-auto custom-scrollbar flex flex-col min-h-0">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-block px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-md border border-primary/20 uppercase font-semibold">
                    Current Question
                  </span>
                  {currentQuestion && (
                    <span className="text-[10px] text-textMuted uppercase tracking-wider">{currentQuestion.type}</span>
                  )}
                </div>
                <div className="pl-3 border-l-2 border-primary/40">
                  {questionsLoading ? (
                    <p className="text-sm text-textMuted italic">Loading question...</p>
                  ) : currentQuestion ? (
                    <p className="text-base sm:text-lg font-medium text-textMain leading-relaxed">
                      {sanitizeText(currentQuestion.question)}
                    </p>
                  ) : (
                    <p className="text-sm text-textMuted italic">No questions found for this interview.</p>
                  )}
                </div>
              </div>
              <div className="mt-auto">
                <div className="flex items-center gap-2 mb-2 px-1">
                  <div className={`w-2 h-2 rounded-full ${isRecording ? 'bg-error animate-pulse' : 'bg-textMuted'}`} />
                  <span className="text-xs font-semibold text-textMuted uppercase tracking-wider">Live Transcript</span>
                  {isRecording && (
                    <div className="flex items-end gap-0.5 h-3 ml-auto">
                      {[0.4, 1, 0.6, 0.9].map((h, i) => (
                        <div
                          key={i}
                          className="w-0.5 bg-error rounded-full animate-pulse"
                          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.1}s` }}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <div
                  className={`p-4 min-h-[100px] border rounded-xl transition-colors ${
                    isRecording ? 'bg-background border-primary/30' : 'bg-background border-white/5'
                  }`}
                >
                  {transcript ? (
                    <p className="text-sm">{transcript}</p>
                  ) : (
                    <p className="text-sm text-textMuted italic opacity-50">Listening...</p>
                  )}
                </div>
                {isSavingAnswer && (
                  <p className="text-[11px] text-primary mt-2 flex items-center gap-1.5">
                    <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Saving your answer...
                  </p>
                )}
                {!isRecording && answeredQuestionIds.has(currentQuestion?.id || '') && (
                  <p className="text-[11px] text-success mt-2">✓ Answer saved for this question</p>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-white/10 flex flex-col items-center gap-3 bg-surface z-10 flex-shrink-0">
              <div className="flex items-center gap-4">
                <button
                  onClick={toggleRecording}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    isRecording
                      ? 'bg-error text-white animate-pulse shadow-[0_0_30px_rgba(239,68,68,0.5)]'
                      : 'bg-primary text-white shadow-lg shadow-primary/30 hover:scale-105'
                  }`}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {isRecording ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    ) : (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                      />
                    )}
                  </svg>
                </button>
              </div>
              <span className="text-[11px] text-textMuted">{isRecording ? 'Tap to stop & save' : 'Tap to answer'}</span>

              {questions.length > 0 && (
                <div className="flex gap-2 w-full mt-1">
                  <button
                    onClick={handleSkipQuestion}
                    disabled={isRecording || currentQuestionIndex >= questions.length - 1}
                    className="flex-1 text-xs font-medium text-textMuted hover:text-textMain bg-surfaceHover hover:bg-white/10 border border-white/10 px-3 py-2 rounded-lg transition-colors disabled:opacity-40"
                  >
                    Skip
                  </button>
                  <button
                    onClick={goToNextQuestion}
                    disabled={isRecording || currentQuestionIndex >= questions.length - 1}
                    className="flex-1 text-xs font-medium text-primary hover:text-white bg-primary/10 hover:bg-primary border border-primary/20 px-3 py-2 rounded-lg transition-colors disabled:opacity-40"
                  >
                    Next Question →
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Code Editor */}
          <div className={`flex-1 flex flex-col min-h-0 ${activeTab === 'code' ? 'block' : 'hidden sm:flex'}`}>
            <div className="h-12 border-b border-white/10 bg-surface flex items-center justify-between px-4 flex-shrink-0">
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="bg-background border border-white/10 text-sm rounded-md px-3 py-1.5 outline-none focus:border-primary text-textMain"
              >
                <option value="cpp">C++</option>
                <option value="python">Python</option>
                <option value="javascript">JavaScript</option>
                <option value="java">Java</option>
              </select>

              <button
                onClick={handleRunCode}
                disabled={result.state === 'running'}
                className="bg-success/10 text-success border border-success/20 hover:bg-success hover:text-white px-4 py-1.5 rounded-md text-sm font-semibold transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {result.state === 'running' ? (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
                {result.state === 'running' ? 'Running...' : 'Run Code'}
              </button>
            </div>

            <div className="flex-1 relative min-h-0">
              <Editor
                height="100%"
                language={language}
                theme="vs-dark"
                value={code}
                onChange={(value) => setCode(value || '')}
                options={{
                  minimap: { enabled: false },
                  fontSize: 15,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  padding: { top: 20 },
                  scrollBeyondLastLine: false,
                  smoothScrolling: true,
                  cursorBlinking: 'smooth',
                }}
              />
            </div>

            {/* Terminal — collapsible with verdict badge */}
            <div
              className={`border-t border-white/10 bg-[#1E1E1E] flex flex-col flex-shrink-0 transition-all ${
                terminalOpen ? 'h-48 sm:h-56' : 'h-9'
              }`}
            >
              <button
                onClick={() => setTerminalOpen(!terminalOpen)}
                className="h-9 border-b border-white/5 bg-[#252526] flex items-center justify-between px-4 flex-shrink-0"
              >
                <span className="text-xs font-semibold text-textMuted tracking-wider">TERMINAL OUTPUT</span>
                <div className="flex items-center gap-3">
                  {verdictBadge()}
                  <svg
                    className={`w-3.5 h-3.5 text-textMuted transition-transform ${terminalOpen ? '' : 'rotate-180'}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {terminalOpen && (
                <div className="flex-1 p-4 overflow-y-auto font-mono text-sm custom-scrollbar whitespace-pre-wrap">
                  {renderExecutionOutput()}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}