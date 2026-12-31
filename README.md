# AlgoStack

**AI-powered DSA learning workspace, Knowledge Vault, and LeetCode companion for long-term interview mastery.**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7.8-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-AI-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Chrome Extension](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-4285F4?logo=googlechrome&logoColor=white)](./algostack-extension)

**[Live Demo](https://algostack-nine.vercel.app)** · **[GitHub Repository](https://github.com/mayureshwar120/AlgoStack)** · **[Companion Extension (ZIP)](./public/algostack-extension.zip)**

---

## Application Preview

| Dashboard | Knowledge Vault |
| :---: | :---: |
| ![AlgoStack Dashboard](./screenshots%20For%20Readme/Screenshot%202026-12-31%20140526.png)<br>*Track solved problems, due revisions, daily streaks, and mastery progress.* | ![AlgoStack Knowledge Vault](./screenshots%20For%20Readme/Screenshot%202026-12-31%20140559.png)<br>*Deep-review workspace with problem details, multi-language tabs, and progress tracking.* |

| Flashcards | Landing Page |
| :---: | :---: |
| ![AlgoStack Flashcards](./screenshots%20For%20Readme/Screenshot%202026-12-31%20140622.png)<br>*Active-recall flashcard decks with language switching and batch generation.* | ![AlgoStack Landing Page](./screenshots%20For%20Readme/Screenshot%202026-12-31%20140448.png)<br>*Overview of the Knowledge Vault, AI analysis, recall tests, and LeetCode extension.* |

---

## About AlgoStack

AlgoStack is a full-stack Data Structures and Algorithms (DSA) platform built for students and software engineers preparing for technical interviews. Instead of letting solved LeetCode problems fade after a single submission, AlgoStack turns every solution into structured, revisitable study material inside a personal **Knowledge Vault**.

Coding practice and structured retention reinforce each other in one loop: you import or write solutions, run code in a multi-language playground, inspect AI-generated breakdowns and interactive walkthroughs, and lock in recall through topic flashcards, similar coding challenges, and timed quizzes—while an adaptive **Learning Engine** prioritizes what to review next. The **Manifest V3 Chrome extension** bridges LeetCode directly to your vault so solved problems are captured in one click without breaking your problem-solving flow.

---

## Key Features

### A. Coding & Problem Solving
- **Knowledge Vault & Problem Management**: Search and filter imported or seeded problems by difficulty (`Easy`, `Medium`, `Hard`) and tags, view statements and core algorithmic patterns, switch across `C++`, `Python`, `Java`, and `C` solution tabs, maintain personal and `future-me` notes, and track section-level completion.
- **Interactive Walkthroughs & Visualizers**: Keyboard-navigable step-by-step execution walkthroughs with visual array pointers, stack frames, and linked node diagrams.
- **Monaco Code Playground**: Multi-language editor (`C++`, `C`, `Python`, `Java`) with custom `stdin` input, compilation/runtime error reporting, execution timing, and locally saved workspace snippets.
- **Sandboxed Code Execution**: Executes playground snippets and practice-challenge test cases through the Piston API (`PISTON_API_URL`) with automatic test-harness generation and an offline simulator fallback.
- **Dashboard, Auth & Workspace Controls**: Tracks solved count, due revisions, daily streaks, weekly activity, mastery accuracy, and milestone achievement certificates; supports email/password auth, Google OAuth, JWT refresh-token rotation, `light`/`dark`/`system` themes, JSON backup export/import, and account reset.

### B. AI-Powered Learning
- **AI Solution Breakdown & Optimal Alternatives**: Uses Google Gemini (`@google/genai`) to analyze your submitted code step-by-step (approach, walkthrough trace, Big-O time/space complexity) and generate a strictly better or alternative implementation in the same language.
- **Topic-Based Flashcard Decks**: Maps problems across 12 standard DSA decks (`Arrays`, `Strings`, `HashMap`, `Linked Lists`, `Stacks & Queues`, `Trees`, `Graphs`, `Dynamic Programming`, `Two Pointers`, `Binary Search`, `Greedy`, and `Backtracking`), generating 25-card batches (up to 100 cards per problem) with `Got It` / `Need Practice` recall persistence.
- **Similar Practice Challenges & Remembering Quizzes**: Uses Groq-hosted Llama models (`llama-3.3-70b-versatile` with `llama-3.1-8b-instant` fallback) to generate two Easy pattern-matched coding challenges with visible/hidden test suites and hint feedback, plus 15-question active-recall MCQ quizzes (`Easy`, `Moderate`, `Hard`) with scoring and explanations.
- **Adaptive Learning Engine**: Synthesizes a daily study plan, hero next-step recommendation, daily mission checklist, 9-topic DSA knowledge map, weak-area diagnostics, pattern exposure breakdown, mistake-memory insights, and study check-ins.
- **Tutorial Recommendations**: Generates search queries, scores YouTube walkthrough videos for relevance, and logs recommendation interaction events.

### C. Chrome Browser Extension
- **Automatic Problem Detection**: Identifies the active LeetCode problem (title, difficulty, slug, and URL) directly on problem pages, including across LeetCode's single-page navigation.
- **Secure Account Synchronization**: Links your AlgoStack session through the web app without requiring manual credential entry inside the extension.
- **One-Click Vault Import**: Sends your solution (`C++`, `C`, `Python`, `Java`, `JavaScript`, `TypeScript`) directly to your Knowledge Vault with duplicate detection.

---

## Browser Extension

The **AlgoStack - LeetCode Companion** (`algostack-extension/`) is built on **Chrome Manifest V3** and connects LeetCode directly to your AlgoStack Knowledge Vault (also available for download at [`public/algostack-extension.zip`](./public/algostack-extension.zip)).

- **Automatic LeetCode Detection & SPA Support**: Automatically activates on LeetCode problem pages, extracts the problem title, difficulty badge, slug, and URL, and stays updated as you switch problems through LeetCode's single-page navigation without a full page reload.
- **Secure Authentication & Session Sync**: Connects with your logged-in AlgoStack account through a guided authorization flow, verifies your active session, and keeps authentication state synchronized between the web app and extension popup.
- **Popup Experience**: Displays connection status (`Connected` / `Connect` / `Session Expired`), detected problem metadata, a solution editor with line count and language selector, inline validation alerts, and a confirmation screen with a direct **Open in AlgoStack** button to jump straight to the problem in your Knowledge Vault.
- **One-Click Solution Import & Production Integration**: Connected to the live AlgoStack backend (`https://algostack-acxi.onrender.com`) and frontend (`https://algostack-nine.vercel.app`), allowing one-click imports with automatic duplicate detection so existing vault entries are not duplicated.

---

## Technology Stack

| Category | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, React Router 7, Zustand, Monaco Editor (`@monaco-editor/react`), Recharts, ReactFlow, Framer Motion, Lucide React |
| **Backend** | Node.js, Express 4, TypeScript, Zod, Pino, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit` |
| **Database** | PostgreSQL (hosted on Supabase) |
| **ORM** | Prisma ORM 7.8 (`@prisma/client`, `@prisma/adapter-pg`, `pg`) |
| **AI** | Google Gemini (`@google/genai`), Groq Chat Completions API (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`) |
| **Browser Extension** | Chrome Extension Manifest V3, TypeScript, `esbuild`, Chrome `tabs` / `storage` / `activeTab` APIs |
| **Deployment & Execution** | Vercel (Frontend), Render (Backend), Supabase (PostgreSQL), Piston API with local fallback (Code Execution) |

---

## System Architecture

```mermaid
flowchart LR
    User["Developer Browser"] --> Web["AlgoStack Frontend (React / Vercel)"]
    LeetCode["LeetCode Problem Page"] --> Ext["Chrome Extension (Manifest V3)"]
    Web <-- "Account Sync" --> Ext
    Web -- "REST API (JWT + Cookies)" --> API["Express Backend (Render)"]
    Ext -- "Auth & Solution Import" --> API
    API -- "Prisma ORM" --> DB["PostgreSQL (Supabase)"]
    API -- "Breakdowns, Flashcards & Tutorials" --> Gemini["Google Gemini API"]
    API -- "Practice Challenges & Recall Quizzes" --> Groq["Groq API"]
    API -- "Sandboxed Code Execution" --> Piston["Piston API"]
```

---

## Getting Started

### Prerequisites
- **Node.js** `20.19+` or `22.12+` (required by Vite 8) and **npm**
- **PostgreSQL** database (local instance or Supabase)
- **Google Gemini API key** (`GEMINI_API_KEY`)
- Optional: `GROK_API_KEY` (Groq API key for practice challenges & quizzes), `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (Google OAuth), `PISTON_API_URL` (defaults to `https://emkc.org/api/v2/piston`)

### 1. Clone the Repository

```bash
git clone https://github.com/mayureshwar120/AlgoStack.git
cd AlgoStack
```

### 2. Install Dependencies

```bash
# Frontend dependencies
npm install

# Backend dependencies
npm --prefix backend install

# Chrome extension dependencies (optional)
npm --prefix algostack-extension install
```

### 3. Environment Configuration

Create `backend/.env` based on [`backend/.env.example`](./backend/.env.example) and `backend/src/utils/env.ts`, and optionally `.env` in the repository root for frontend overrides:

| Scope | Variable | Description |
| --- | --- | --- |
| Backend | `PORT` | API server port (default `4000`) |
| Backend | `DATABASE_URL` | PostgreSQL connection string (required) |
| Backend | `DIRECT_URL` | Direct PostgreSQL URL used by Prisma migrations (optional) |
| Backend | `CLIENT_URL` | Allowed frontend origin (default `http://localhost:5173`) |
| Backend | `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Secrets for signing access and refresh JWTs |
| Backend | `GEMINI_API_KEY` | Google Gemini API key (required) |
| Backend | `GROK_API_KEY` | Groq API key for practice challenges and recall quizzes (optional) |
| Backend | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials (optional) |
| Backend | `PISTON_API_URL` | Piston execution endpoint (optional; defaults to `https://emkc.org/api/v2/piston`) |
| Frontend | `VITE_API_URL` | Backend API base URL (defaults to `http://localhost:4000/api`) |
| Frontend | `VITE_GOOGLE_CLIENT_ID` | Fallback Google OAuth client ID (optional) |

### 4. Database Setup & Application Startup

Generate the Prisma client and apply migrations in `backend/`:

```bash
npm --prefix backend run prisma:generate
npx --prefix backend prisma migrate deploy
```

Start the **Backend** (`http://localhost:4000`) and **Frontend** (`http://localhost:5173`) in separate terminals:

```bash
# Start backend API
npm run dev:api

# Start frontend web app
npm run dev
```

To build the Chrome extension locally, run `npm --prefix algostack-extension run build` and load `algostack-extension/dist` unpacked at `chrome://extensions` with **Developer mode** enabled.

---

## Project Structure

```text
AlgoStack/
├── src/                        # React frontend
│   ├── components/             # Layout, routing guards, and shared UI primitives
│   ├── features/               # Auth, Dashboard, Import, Knowledge Vault, Learning Engine, Playground, Flashcards, Account
│   ├── services/               # REST API client and domain service wrappers
│   └── store/                  # Zustand auth and user settings stores
├── backend/                    # Express + TypeScript API
│   ├── prisma/                 # Prisma schema, SQL migrations, and seed script
│   └── src/modules/            # auth, account, problems, ai, flashcards, learning, execution, recommendations
├── algostack-extension/        # Manifest V3 Chrome extension
│   ├── src/background/         # Service worker listening for LeetCode tab updates
│   ├── src/content/            # LeetCode DOM/SPA detector & AlgoStack auth bridge
│   ├── src/popup/              # Extension popup UI and import controller
│   ├── build.mjs               # esbuild bundler and icon/static asset generator
│   └── manifest.json           # Extension MV3 manifest
├── public/                     # Static assets and downloadable algostack-extension.zip
└── scripts/                    # Auth and streak verification scripts
```
