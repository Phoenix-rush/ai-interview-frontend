import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-textMain selection:bg-primary/30">
      
      {/* Navbar */}
      <header className="fixed top-0 w-full border-b border-white/10 bg-background/80 backdrop-blur-md z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="font-bold text-xl tracking-tight text-white">MockAI</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium text-textMuted hover:text-white transition-colors">
              Log in
            </Link>
            <Link href="/register" className="bg-primary hover:bg-primaryHover text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors shadow-lg shadow-primary/25">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="pt-32 pb-16 sm:pt-40 sm:pb-24 overflow-hidden relative">
        {/* Background Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-primary/20 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm text-textMuted mb-8 animate-fade-in-up opacity-0 [animation-fill-mode:forwards]">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
            Version 1.0 is now live
          </div>
          
          <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight text-white mb-6 animate-fade-in-up opacity-0 [animation-fill-mode:forwards] [animation-delay:100ms]">
            Master your next <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">
              Technical Interview
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl text-textMuted max-w-2xl mx-auto mb-10 animate-fade-in-up opacity-0 [animation-fill-mode:forwards] [animation-delay:200ms]">
            Upload your resume, configure your target role, and practice with an AI interviewer that provides real-time feedback, code evaluation, and actionable insights.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20 animate-fade-in-up opacity-0 [animation-fill-mode:forwards] [animation-delay:300ms]">
            <Link href="/register" className="w-full sm:w-auto bg-primary hover:bg-primaryHover text-white font-bold text-lg px-8 py-4 rounded-xl transition-all shadow-lg shadow-primary/25 hover:-translate-y-1">
              Start Practicing for Free
            </Link>
            <Link href="#features" className="w-full sm:w-auto bg-surface hover:bg-white/5 text-white font-semibold text-lg px-8 py-4 rounded-xl border border-white/10 transition-all">
              See How it Works
            </Link>
          </div>

          {/* Product Preview Mockup */}
          <div className="relative max-w-5xl mx-auto animate-fade-in-up opacity-0 [animation-fill-mode:forwards] [animation-delay:400ms]">
            {/* Glow behind the mockup */}
            <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-blue-400/10 to-primary/20 blur-3xl rounded-3xl pointer-events-none" />

            {/* Browser chrome frame */}
            <div className="relative bg-surface border border-white/10 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden">
              {/* Fake browser top bar */}
              <div className="h-10 bg-surfaceHover border-b border-white/10 flex items-center px-4 gap-2 flex-shrink-0">
                <span className="w-3 h-3 rounded-full bg-error/70" />
                <span className="w-3 h-3 rounded-full bg-amber-400/70" />
                <span className="w-3 h-3 rounded-full bg-success/70" />
                <div className="ml-4 h-5 flex-1 max-w-xs bg-background rounded-md flex items-center px-3 text-[10px] text-textMuted">
                  mockai.app/interview/frontend-dev
                </div>
              </div>

              {/* Interview room preview */}
              <div className="flex flex-col sm:flex-row h-[380px] text-left">
                {/* Left: AI panel */}
                <div className="w-full sm:w-[38%] border-b sm:border-b-0 sm:border-r border-white/10 bg-surfaceHover flex flex-col">
                  <div className="h-28 border-b border-white/10 flex flex-col items-center justify-center bg-background flex-shrink-0">
                    <div className="w-14 h-14 rounded-full bg-surface border border-primary shadow-[0_0_30px_rgba(99,102,241,0.4)] flex items-center justify-center">
                      <div className="flex gap-1 items-end h-5">
                        <span className="w-1 bg-primary rounded-full animate-bounce h-full" />
                        <span className="w-1 bg-primary rounded-full animate-bounce h-3" style={{ animationDelay: '0.1s' }} />
                        <span className="w-1 bg-primary rounded-full animate-bounce h-full" style={{ animationDelay: '0.2s' }} />
                        <span className="w-1 bg-primary rounded-full animate-bounce h-2" style={{ animationDelay: '0.3s' }} />
                      </div>
                    </div>
                    <p className="text-[9px] font-medium text-primary uppercase tracking-wider mt-2">AI is speaking...</p>
                  </div>
                  <div className="p-4 flex-1">
                    <span className="inline-block px-2 py-0.5 bg-primary/10 text-primary text-[9px] rounded-md border border-primary/20 uppercase font-semibold mb-2">
                      Question 3 / 8
                    </span>
                    <p className="text-xs text-textMain leading-relaxed pl-2 border-l-2 border-primary/40">
                      Find the longest palindromic substring. Explain your approach.
                    </p>
                  </div>
                </div>

                {/* Right: Code editor preview */}
                <div className="flex-1 flex flex-col bg-[#1E1E1E]">
                  <div className="h-9 border-b border-white/10 bg-surface flex items-center justify-between px-3 flex-shrink-0">
                    <span className="text-[10px] text-textMuted bg-background px-2 py-1 rounded border border-white/10">C++</span>
                    <span className="text-[10px] font-semibold text-success bg-success/10 border border-success/20 px-2 py-1 rounded">
                      Run Code
                    </span>
                  </div>
                  <div className="flex-1 p-4 font-mono text-[11px] leading-relaxed overflow-hidden">
                    <p><span className="text-purple-400">bool</span> <span className="text-blue-300">isPalindrome</span>(<span className="text-blue-200">string</span>&amp; s) {'{'}</p>
                    <p className="pl-4"><span className="text-purple-400">int</span> l = 0, r = s.size() - 1;</p>
                    <p className="pl-4"><span className="text-purple-400">while</span> (l &lt; r) {'{'}</p>
                    <p className="pl-8"><span className="text-purple-400">if</span> (s[l++] != s[r--]) <span className="text-purple-400">return false</span>;</p>
                    <p className="pl-4">{'}'}</p>
                    <p className="pl-4"><span className="text-purple-400">return true</span>;</p>
                    <p>{'}'}</p>
                  </div>
                  <div className="h-16 border-t border-white/10 bg-[#151515] px-4 py-2 flex-shrink-0">
                    <p className="text-[9px] text-textMuted uppercase tracking-wider mb-1">Output</p>
                    <p className="text-[10px] text-success font-mono">✓ Accepted · Runtime: 4ms</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating score badge */}
            <div className="hidden sm:flex absolute -right-6 top-16 bg-surface border border-white/10 rounded-xl px-4 py-3 shadow-xl items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-success/10 border border-success/30 flex items-center justify-center text-success font-bold text-sm">
                A
              </div>
              <div>
                <p className="text-xs font-semibold text-textMain">92 / 100</p>
                <p className="text-[10px] text-textMuted">Great communication</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Features Section */}
      <section id="features" className="py-20 bg-surface border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Everything you need to get hired</h2>
            <p className="text-textMuted max-w-2xl mx-auto">Skip the generic prep. Get personalized mock interviews tailored strictly to your actual resume and target role.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-background border border-white/10 p-8 rounded-2xl hover:border-primary/50 transition-colors group">
              <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Smart Resume Parsing</h3>
              <p className="text-textMuted text-sm leading-relaxed">
                Just drop your PDF. Our AI instantly analyzes your past experience, skills, and projects to generate highly relevant interview questions.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-background border border-white/10 p-8 rounded-2xl hover:border-primary/50 transition-colors group">
              <div className="w-12 h-12 bg-blue-500/10 text-blue-400 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Live Code Evaluation</h3>
              <p className="text-textMuted text-sm leading-relaxed">
                Tackle algorithm and system design rounds in a built-in code editor. The AI evaluates your logic and approach in real-time.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-background border border-white/10 p-8 rounded-2xl hover:border-primary/50 transition-colors group">
              <div className="w-12 h-12 bg-success/10 text-success rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Deep Feedback Reports</h3>
              <p className="text-textMuted text-sm leading-relaxed">
                Get a comprehensive scorecard after every session. Identify weak points, track your streak, and see exactly how to improve your answers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-background py-10 text-center">
        <p className="text-textMuted text-sm">
          Built for developers, by developers. © 2026 MockAI. All rights reserved.
        </p>
      </footer>
    </div>
  );
}