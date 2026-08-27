# 🎙️ AI Interview Platform — Frontend

The client for an AI-powered mock interview platform — upload a resume, get AI-generated interview questions tailored to your target role, go through a live voice + coding interview room, and walk away with a detailed, AI-graded performance report.

Built solo, end-to-end — auth flows, real-time voice capture, an embedded code editor with sandboxed execution, AI feedback reports with interactive charts, and a full responsive dashboard.

![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-06B6D4?logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/State-Zustand-orange)
![Monaco](https://img.shields.io/badge/Editor-Monaco-007ACC?logo=visualstudiocode&logoColor=white)

---

## ✨ Features

**Authentication & Security**
- Login / Register with JWT-based sessions (access token in cookies, user profile persisted via Zustand)
- Forgot password / reset password / email verification flows
- Route protection — unauthenticated users are redirected before any protected page renders
- Client-side XSS sanitization (`isomorphic-dompurify`) on top of backend sanitization — belt and suspenders

**Resume Upload & AI Parsing**
- Drag-and-drop PDF upload with client-side validation (file type, 5MB size limit)
- Live "AI extracted profile" preview — parsed skills, name, experience — once the backend finishes processing
- Resume management with delete functionality

**Interview Setup**
- 3-step wizard: target role → difficulty → duration
- AI-generated question preview before starting, with a one-click regenerate option

**Live Interview Room**
- Real interview questions fetched from the backend and narrated aloud (Web Speech API `SpeechSynthesis`)
- Voice answers captured live via `SpeechRecognition`, transcribed in real time, and saved per question
- Skip / Next question navigation with per-question answer tracking
- Monaco-powered code editor (C++, Python, JavaScript, Java) with language-specific boilerplate
- Code runs against the backend's sandboxed execution engine — distinguishes Accepted / Compile Error / Runtime Error / Time Limit Exceeded, with a proper terminal-style output panel
- Live countdown timer with urgency states, auto-ends and triggers feedback generation when time runs out

**AI Feedback Report**
- Radar chart of the 5-category rubric (Communication, Technical, Problem Solving, Confidence, Time Management)
- Overall grade badge, strengths, weaknesses, and actionable suggestions
- Expandable per-question accordion — your answer next to the AI's critique and model answer
- Polls the backend until the async feedback job finishes, with a proper loading state

**Dashboard**
- Summary metric cards (total interviews, average score, highest score, current streak)
- Score trend line chart and average-skill radar chart across past interviews
- Recent interviews table, with a real empty state for first-time users

**History**
- Full interview history with role/difficulty filters and pagination

**Admin Panel**
- Platform stats, user table with role/status, ban/unban actions — gated by the logged-in user's role

**Settings**
- Update display name, change password (current-password confirmation required)

---

## 🏗️ Architecture

```
User (Browser)
      │
      ▼
Next.js 14 (App Router, SSR + CSR)
      │
      ├── Auth Pages ── JWT cookies + Zustand persisted store
      ├── Resume ── Drag-and-drop upload → Backend API → AI-parsed preview
      ├── Interview Setup ── 3-step wizard → AI question generation
      ├── Interview Room
      │     ├── Voice capture (SpeechRecognition → transcript)
      │     ├── Text-to-speech (SpeechSynthesis → question narration)
      │     ├── Monaco Editor → Backend sandbox execution
      │     └── Live timer with auto-submit
      ├── Feedback ── Polling → Radar + grade + per-question breakdown
      ├── Dashboard ── Charts (Recharts) + metric cards
      ├── Admin ── RBAC-gated platform management
      │
      └── Axios instance (auto-attaches JWT, handles refresh + logout)

Backend: https://github.com/Phoenix-rush/ai-interview-backend
```

---

## 🛠️ Tech Stack

| Concern | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| State | Zustand (+ persist middleware for auth) |
| HTTP | Axios (with JWT interceptor + token refresh) |
| Code Editor | Monaco Editor (`@monaco-editor/react`) |
| Charts | Recharts (radar, line, bar) |
| Voice | Web Speech API (`SpeechSynthesis` + `SpeechRecognition`) |
| Auth Storage | HTTP cookies (`js-cookie`) + persisted Zustand store |
| Sanitization | `isomorphic-dompurify` (client-side XSS defense) |
| Deployment | Vercel |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- The [backend](https://github.com/Phoenix-rush/ai-interview-backend) running locally (or a deployed backend URL)
- **Google Chrome** recommended — `SpeechRecognition` support varies across browsers

### Installation

```bash
git clone https://github.com/Phoenix-rush/ai-interview-frontend.git
cd ai-interview-frontend
npm install
```

### Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

Point this at your deployed backend URL in production.

### Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000`.

---

## 📡 Pages

| Route | Description | Auth |
|---|---|---|
| `/` | Landing page | — |
| `/login` | Login | — |
| `/register` | Create account | — |
| `/forgot-password` | Request password reset | — |
| `/reset-password` | Set new password via token | — |
| `/verify-email` | Email verification landing | — |
| `/dashboard` | Main dashboard with stats & charts | ✅ |
| `/resume` | Upload + view AI-parsed resume | ✅ |
| `/interview/setup` | Configure a new AI interview | ✅ |
| `/interview/[id]` | Live voice + coding interview room | ✅ |
| `/interview/[id]/feedback` | AI feedback report | ✅ |
| `/history` | Past interviews, filterable & paginated | ✅ |
| `/admin` | Platform administration | ✅ Admin |
| `/settings` | Profile & password management | ✅ |

---

## 📁 Project Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── login/
│   │   ├── register/
│   │   ├── forgot-password/
│   │   ├── reset-password/
│   │   ├── verify-email/
│   │   ├── dashboard/
│   │   ├── resume/
│   │   ├── interview/
│   │   │   ├── setup/
│   │   │   └── [id]/
│   │   │       └── feedback/
│   │   ├── history/
│   │   ├── admin/
│   │   ├── settings/
│   │   ├── layout.tsx          # Root layout + metadata
│   │   ├── page.tsx            # Landing page
│   │   └── globals.css
│   ├── components/
│   │   └── ProtectedRoute.tsx  # Auth guard wrapper
│   ├── store/
│   │   └── useAuthStore.ts     # Zustand auth store (persisted)
│   └── lib/
│       ├── api.ts              # Axios instance + auth interceptor
│       └── sanitize.ts         # Client-side text sanitization
├── public/
├── tailwind.config.ts
├── next.config.mjs
└── package.json
```

---

## 🔒 Notes

- The access token lives in a cookie and is attached to every request via an Axios interceptor — no manual header wiring needed per call.
- All AI-generated and user-submitted text (names, resume data, interview questions/answers) is sanitized client-side before rendering, on top of the backend's own sanitization — defense-in-depth against stored XSS.
- Voice features degrade gracefully — if `SpeechRecognition` isn't supported in the user's browser, the rest of the interview room (code editor, manual answer flow) still works.
- Zustand's `persist` middleware handles auth hydration — a loading state prevents flash-of-unauthenticated-content on page refresh.

---

## 🔗 Related

- **Backend**: [ai-interview-backend](https://github.com/Phoenix-rush/ai-interview-backend)
- **Live Demo**: [ai-interview-frontend-beige-sigma.vercel.app](https://ai-interview-frontend-beige-sigma.vercel.app)

---

## 📄 License

MIT