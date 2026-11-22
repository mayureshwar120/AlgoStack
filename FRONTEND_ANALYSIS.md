# RecallHUB Frontend Architectural Analysis

This document provides a comprehensive architectural report of the RecallHUB frontend codebase (previously named ProCode). RecallHUB is a web-based platform designed for developers to manage LeetCode solutions, track YouTube playlist-based tutorials (Learning Engine), review algorithms using flashcards, and run sandboxed code snippets in a custom playground.

---

## 1. Pages and Route Map

RecallHUB uses `react-router-dom` (v7) in [src/App.tsx](file:///d:/PROCODE/src/App.tsx) to manage application routing. Some routes are public (landing, login, registration, password recovery), while core workspaces are protected and wrapped in an application shell layout.

### Route Definitions
*   **Public Routes:**
    *   `/` ➔ [LandingPage.tsx](file:///d:/PROCODE/src/features/landing/pages/LandingPage.tsx): Product marketing page containing features description, quick LeetCode URL import redirects, and product details.
    *   `/login` ➔ [LoginPage.tsx](file:///d:/PROCODE/src/features/auth/pages/LoginPage.tsx): User login form interface.
    *   `/register` ➔ [RegisterPage.tsx](file:///d:/PROCODE/src/features/auth/pages/RegisterPage.tsx): User account registration form.
    *   `/forgot-password` ➔ [ForgotPasswordPage.tsx](file:///d:/PROCODE/src/features/auth/pages/ForgotPasswordPage.tsx): Form to request a password recovery email.
*   **Protected Workspaces (Wrapped inside [ProtectedRoute.tsx](file:///d:/PROCODE/src/components/routing/ProtectedRoute.tsx) and [AppLayout.tsx](file:///d:/PROCODE/src/components/layout/AppLayout.tsx)):**
    *   `/dashboard` ➔ [DashboardPage.tsx](file:///d:/PROCODE/src/features/dashboard/DashboardPage.tsx): Aggregated statistics, daily goals, recent learning activities, study time stats, weak areas, and streak/mastery visualization.
    *   `/import` ➔ [ImportPage.tsx](file:///d:/PROCODE/src/features/import/pages/ImportPage.tsx): Allows importing a LeetCode problem statement and source code.
    *   `/vault` ➔ [KnowledgeVaultPage.tsx](file:///d:/PROCODE/src/features/vault/pages/KnowledgeVaultPage.tsx): Catalog of all imported and seeded problems, filtered by tag and difficulty.
    *   `/vault/:problemId` ➔ [ProblemDetailsPage.tsx](file:///d:/PROCODE/src/features/vault/pages/ProblemDetailsPage.tsx) (delegates to [KnowledgeVaultView.tsx](file:///d:/PROCODE/src/features/vault/components/KnowledgeVaultView.tsx)): Workspace containing logic breakdown, interactive code review, AI variations, a remembering test, and notes edit fields.
    *   `/learning-engine` ➔ [LearningEnginePage.tsx](file:///d:/PROCODE/src/features/learning/pages/LearningEnginePage.tsx): Tracks video tutorials using custom play-lists, provides a study focus timer, auto-saved scratchpad notes, and learning achievements.
    *   `/playground` ➔ [PlaygroundPage.tsx](file:///d:/PROCODE/src/features/playground/pages/PlaygroundPage.tsx): Custom Monaco code editor running simulated compilation sandboxes for C, C++, Python, and Java.
    *   `/flashcards` ➔ [FlashcardsPage.tsx](file:///d:/PROCODE/src/features/flashcards/pages/FlashcardsPage.tsx): Deck selection categorized by algorithmic topics.
    *   `/flashcards/:deckId` ➔ [DeckPage.tsx](file:///d:/PROCODE/src/features/flashcards/pages/DeckPage.tsx): Lists problems in a selected card deck.
    *   `/flashcards/:deckId/:problemId` ➔ [ReviewPage.tsx](file:///d:/PROCODE/src/features/flashcards/pages/ReviewPage.tsx): Active memory flashcards showing questions, complexities, code implementations, and answers.
    *   `/account` ➔ [AccountPage.tsx](file:///d:/PROCODE/src/features/account/pages/AccountPage.tsx): User profile setup, coding/learning store defaults, local backups (Import/Export), and database reset controls.
*   **Redirects:**
    *   `/memory-engine` ➔ Redirects to `/learning-engine`
    *   `/profile` ➔ Redirects to `/account`
    *   `/settings` ➔ Redirects to `/account`
    *   `*` (Fallback) ➔ Redirects to `/`

---

## 2. Features and Modules

RecallHUB's codebase is divided into modular feature directories under `src/features`:

1.  **`auth` (Authentication):** Implements pages for login, signup, forgot password, and components for social OAuth sign-ins.
2.  **`dashboard` (Analytics Dashboard):** Computes statistics (solved, revisions due, streaks, mastery), tracks weak areas, handles daily goals, and aggregates activity timelines.
3.  **`import` (LeetCode Problem Parser):** Extracts LeetCode problem metadata, validates URLs, detects source code languages, handles imports conflict resolution, and saves them into the vault.
4.  **`vault` (Knowledge Vault & Study Workspace):** Displays problem statements, lists related YouTube video tutorials, outlines comparative solutions (Original/Brute Force vs Better/Optimal), runs memory-reconstruction code tests, and saves notes.
5.  **`learning` (Learning Engine / Playlist Syllabus Tracker):** Parses YouTube playlists into a course outline, incorporates a study focus stopwatch (adds study seconds), auto-saves scratchpad logs, and triggers configurable gamified achievements.
6.  **`playground` (Interactive Code Editor):** Monaco-editor panel enabling sandboxed code execution, input/output consoles, custom script file saving, updates, and deletion.
7.  **`flashcards` (Memory Revision Decks):** Displays questions, complexities (Time/Space), and solution snippets in different languages.
8.  **`account` (Preferences & Storage Backups):** Manages user preferences (theme, language, font size, tabs), and exports/imports system backups.
9.  **`landing` (Product Portal):** Marketing landing page.
10. **`placeholders` (Development Queues):** Holds simple UI states for upcoming modules.

---

## 3. Zustand Stores

RecallHUB implements global client-side state management using **Zustand** stores inside the `src/store` folder. There are no Redux stores or custom React Context Providers.

### A. Authentication Store
Defined in: [src/store/authStore.ts](file:///d:/PROCODE/src/store/authStore.ts)
*   **Hook Name:** `useAuthStore`
*   **State Interface (`AuthState`):**
    *   `user: User | null` — Current logged-in user profile information.
    *   `token: string | null` — Active session token.
    *   `isAuthenticated: boolean` — True if session token is populated.
    *   `isLoading: boolean` — Loading state indicator for authentication requests.
    *   `error: string | null` — Error feedback.
*   **Actions:**
    *   `hydrate()`: Checks localStorage for active sessions (migrates old ProCode tokens if present) and updates state.
    *   `login(email, password)`: Authenticates user credentials (delegates mock delay to auth service).
    *   `register(name, email, password)`: Registers a user profile.
    *   `forgotPassword(email)`: Submits recovery link requests.
    *   `oauth(provider)`: Simulates GitHub or Google login.
    *   `logout()`: Clears active storage session values and resets states.
    *   `updateProfile(name, email)`: Saves user profile details in state and updates `recallhub_session_user` in localStorage.

### B. Settings & Workspace Store
Defined in: [src/store/settingsStore.ts](file:///d:/PROCODE/src/store/settingsStore.ts)
*   **Hook Name:** `useSettingsStore`
*   **State Interface (`SettingsState`):**
    *   `theme: 'light' | 'dark' | 'system'` — Interface theme preference.
    *   `defaultLanguage: VaultLanguage` — Preferred coding language for the vault (C, C++, Java, Python).
    *   `fontSize: number` — Editor typography size (default: 14).
    *   `tabSize: number` — Editor indent tab width (default: 4).
    *   `wordWrap: 'on' | 'off'` — Editor line wrap configuration.
    *   `dailyGoal: number` — Daily target problem count.
    *   `defaultDifficulty: 'Easy' | 'Medium' | 'Hard' | 'Mixed'` — Vault filters.
    *   `flashcardLanguage: VaultLanguage` — Defaults code solutions displayed inside flashcards.
*   **Actions:**
    *   `updateSettings(settings)`: Partially updates configurations and saves values in `recallhub_settings`.
    *   `reset()`: Removes setting entries from storage and applies default presets.

---

## 4. API Client and Mock Data Sources

### A. HTTP API Client
RecallHUB uses a customized fetch client in [src/services/apiClient.ts](file:///d:/PROCODE/src/services/apiClient.ts) to interface with the backend API.
*   **Base URL:** Reads `import.meta.env.VITE_API_URL` (falls back to `http://localhost:4000/api`).
*   **Authentication:** Automatically attaches the active JWT token via the `Authorization: Bearer <token>` header, fetching from `recallhub_session_token` or `procode_session_token`.
*   **Error Handling:** Evaluates response statuses; on failure, parses error messages and throws `ApiError` objects.

### B. API Integration & Services
The frontend implements hybrid services in `src/services` that attempt API requests and fallback to localStorage database configurations when the backend server is offline:

| Service File | Method | API Endpoint | Call Type | Fallback / Local Storage Behavior |
| :--- | :--- | :--- | :--- | :--- |
| [authService.ts](file:///d:/PROCODE/src/services/authService.ts) | `login` / `register` / `forgotPassword` / `oauth` | None (Mocked) | Mocked | Simulates delays (`setTimeout`) and writes `recallhub_session_token` & `recallhub_session_user` keys to localStorage. |
| [problemService.ts](file:///d:/PROCODE/src/services/problemService.ts) | `listProblems` | None (Mocked) | Mocked | Reads from `recallhub_problems` key (seeded with mock list from `seedProblems.ts`). |
| [problemService.ts](file:///d:/PROCODE/src/services/problemService.ts) | `listNotes(problemId)` | `GET /problems/:problemId/notes` | Hybrid | Returns mock list from `recallhub_notes` if request fails. |
| [problemService.ts](file:///d:/PROCODE/src/services/problemService.ts) | `saveNote(problemId, type, body)` | `POST /problems/:problemId/notes` | Hybrid | Saves into `recallhub_notes` list in storage if request fails. |
| [problemService.ts](file:///d:/PROCODE/src/services/problemService.ts) | `getProblemIntelligence` | None (Mocked) | Mocked | Reads intelligence cache from `recallhub_problem_intelligence_cache`. |
| [solutionService.ts](file:///d:/PROCODE/src/services/solutionService.ts) | `getSolution` / `saveSolution` | None (Mocked) | Mocked | Interacts with `recallhub_user_solutions` in localStorage. |
| [vaultProgressService.ts](file:///d:/PROCODE/src/services/vaultProgressService.ts) | `getProgress(problemId)` | `GET /problems/:problemId/vault-progress` | Hybrid | Retrieves progress from `recallhub_vault_progress` in localStorage on API failure. |
| [vaultProgressService.ts](file:///d:/PROCODE/src/services/vaultProgressService.ts) | `updateProgress(problemId, patch)` | `PUT /problems/:problemId/vault-progress` | Hybrid | Saves updates to `recallhub_vault_progress` on API failure. |
| [vaultProgressService.ts](file:///d:/PROCODE/src/services/vaultProgressService.ts) | `completeRememberingTest` | `POST /problems/:problemId/remembering-test` | Hybrid | Appends attempt details into `recallhub_remembering_attempts` in localStorage. |

### C. Seed & Mock Data Sources
1.  **[src/data/seedProblems.ts](file:///d:/PROCODE/src/data/seedProblems.ts):** Preloaded LeetCode problem data (e.g., Two Sum, Add Two Numbers, Reverse Linked List) along with default personal notes, and default problem intelligence objects.
2.  **[src/data/problemLessonContent.ts](file:///d:/PROCODE/src/data/problemLessonContent.ts) & [src/data/cSolutionSnippets.ts](file:///d:/PROCODE/src/data/cSolutionSnippets.ts):** Language-specific code snippets for brute force, better, and optimal solution steps.
3.  **[src/features/flashcards/data/flashcardData.ts](file:///d:/PROCODE/src/features/flashcards/data/flashcardData.ts):** Standard revision cards including questions, complexity estimates, and code mappings across C++, Python, Java, and C.
4.  **[src/features/learning/providers/playlistProvider.ts](file:///d:/PROCODE/src/features/learning/providers/playlistProvider.ts):** Unrecognized URL checker containing preset YouTube syllabus configurations (Python Complete Basics, DSA Bootcamp, Modern React & TS Masterclass).

---

## 5. Local Storage Usages

RecallHUB uses client-side local storage persistence for settings, playgrounds, learning tracks, and progress. To maintain backward compatibility, it includes auto-migration routines to convert legacy ProCode keys (`procode_*`) into RecallHUB keys (`recallhub_*`).

### Key Registry
*   `recallhub_session_token` — Stores the JWT token for active sessions.
*   `recallhub_session_user` — Caches the active User profile.
*   `recallhub_settings` — Saves editor parameters and preferences.
*   `recallhub_playgrounds` — Array of sandboxed code files in the custom playground workspace.
*   `recallhub_problems` — Database of all active vault problems (custom and default).
*   `recallhub_notes` — Array of problem study notes.
*   `recallhub_problem_intelligence_cache` — Cached AI explanations, similar questions, and learning tips.
*   `recallhub_user_solutions` — Source code submissions from users.
*   `recallhub_vault_progress` — Tracks problem checklists (e.g., problem review, logic review, test status).
*   `recallhub_remembering_attempts` — Chronological history of active code test submissions.
*   `recallhub_daily_goal` — Target settings and problem counters for the daily goals widget.
*   `recallhub_learning_tracks` — Array of imported YouTube playlists, including status mappings and user notes.
*   `recallhub_learning_statistics` — Tracks study seconds (today, weekly, total hours, and date).
*   `recallhub_learning_achievements` — Unlocked achievements log.

*Note: Migrations are managed centrally in [src/services/storageService.ts](file:///d:/PROCODE/src/services/storageService.ts) and within individual service files.*

---

## 6. TypeScript Interfaces & Data Models

Primary data interfaces are defined in [src/types/domain.ts](file:///d:/PROCODE/src/types/domain.ts) and [src/features/playground/types.ts](file:///d:/PROCODE/src/features/playground/types.ts).

### Key Data Interfaces

```typescript
// src/types/domain.ts

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type ProblemStatus = 'Draft' | 'Not Started' | 'In Progress' | 'Solved' | 'Needs Review';
export type CodeLanguage = 'Python' | 'Java' | 'C++' | 'JavaScript';
export type VaultLanguage = 'cpp' | 'python' | 'c' | 'java';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider?: 'email' | 'github' | 'google';
}

export interface Problem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  status: ProblemStatus;
  acceptanceRate: number;
  description: string;
  constraints: string[];
  relatedProblemIds: string[];
  sourceUrl: string;
}

export interface SolutionExplanation {
  label: 'Brute Force' | 'Better' | 'Optimal';
  approach: string;
  steps: string[];
  timeComplexity: string;
  spaceComplexity: string;
}

export interface UserSolution {
  id: string;
  problemId: string;
  userId?: string;
  sourceCode: string;
  language: CodeLanguage | string;
  submissionDate: string;
  importedFromLeetcode: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProblemIntelligence {
  problemId: string;
  generatedBy: 'seed' | 'ai';
  generatedAt: string;
  cacheKey: string;
  stale: boolean;
  coreIdea: {
    mainPattern: string;
    intuition: string;
    keyInsight: string;
  };
  solutionHub: SolutionExplanation[];
  commonMistakes: string[];
  interviewTips: string[];
  youtubeVideos?: YouTubeVideo[];
  similarQuestions?: SimilarQuestion[];
}

export interface Note {
  id: string;
  problemId: string;
  type: 'personal' | 'future-me';
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultProgress {
  problemId: string;
  language: VaultLanguage;
  problemReview: boolean;
  logicReview: boolean;
  rememberingTest: boolean;
  notesAdded: boolean;
  testDraftCode?: string;
  testDurationSeconds?: number;
  testCompletedAt?: string;
  updatedAt: string;
}

export interface RememberingTestAttempt {
  problemId: string;
  code: string;
  language: VaultLanguage;
  durationSeconds: number;
  completedAt: string;
}

export interface ProblemImport {
  id: string;
  url: string;
  slug: string;
  title: string;
  language: string;
  code: string;
  notes?: string;
  tags: string[];
  difficulty: string;
  importedAt: string;
  lastEdited: string;
  version: number;
  status: 'Imported' | 'Processing' | 'Generated' | 'Failed';
}

export interface LearningTrack {
  id: string;
  title: string;
  thumbnailUrl: string;
  totalVideos: number;
  videos: TrackVideo[];
  importedAt: string;
  lastVideoId?: string;
  notes?: string;
}

export interface TrackVideo {
  id: string;
  title: string;
  url: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  duration?: string;
  playlistContextUrl: string;
}

export interface StudyStatistics {
  todaySeconds: number;
  weeklySeconds: number;
  totalHours: number;
  lastUpdatedDate: string;
}

export interface LearningAchievement {
  id: string;
  unlockedAt: string;
}

// src/features/playground/types.ts
export interface SavedPlayground {
  id: string;
  title: string;
  language: VaultLanguage;
  code: string;
  input: string;
  createdAt: string;
  updatedAt: string;
}
```

---

## 7. Forms Registry

Below are the active user forms implemented in the codebase:

| Page / Component | Form Action | Input Fields | State / Storage Impact |
| :--- | :--- | :--- | :--- |
| [LoginPage.tsx](file:///d:/PROCODE/src/features/auth/pages/LoginPage.tsx) | `onSubmit` calls `authStore.login(email, password)` | Email (`email`), Password (`password`) | Sets user session data in `authStore` and writes to `recallhub_session_token`. |
| [RegisterPage.tsx](file:///d:/PROCODE/src/features/auth/pages/RegisterPage.tsx) | `onSubmit` calls `authStore.register(name, email, password)` | Name (`name`), Email (`email`), Password (`password`) | Sets user session data and registers user. |
| [ForgotPasswordPage.tsx](file:///d:/PROCODE/src/features/auth/pages/ForgotPasswordPage.tsx) | `onSubmit` calls `authStore.forgotPassword(email)` | Email (`email`) | Sets temporary loading status and triggers email dispatch simulation. |
| [EditProfileModal.tsx](file:///d:/PROCODE/src/features/account/components/EditProfileModal.tsx) | `onSubmit` calls `authStore.updateProfile(name, email)` | Name (`name`), Email (`email`) | Updates `user` object in `authStore` and `recallhub_session_user`. |
| [ImportPage.tsx](file:///d:/PROCODE/src/features/import/pages/ImportPage.tsx) | `onImport` triggers `performImport('new' \| 'update')` | Leetcode URL (`url`), Solution Code (`code`), Personal notes (`notes`) | Saves `ProblemImport` to `recallhub_imports`. Syncs database items via `upsertProblem` (`recallhub_problems`), `saveSolution` (`recallhub_user_solutions`), and `upsertIntelligence` (`recallhub_problem_intelligence_cache`). |
| [LearningEnginePage.tsx](file:///d:/PROCODE/src/features/learning/pages/LearningEnginePage.tsx) | `onSubmit` calls `importTrack(inputUrl)` | YouTube Playlist URL (`inputUrl`) | Adds a `LearningTrack` to `recallhub_learning_tracks`. |
| [SavePlaygroundModal.tsx](file:///d:/PROCODE/src/features/playground/components/SavePlaygroundModal.tsx) | `onSubmit` calls `onSave(title)` | Script name (`title`) | Appends or updates `SavedPlayground` items in `recallhub_playgrounds`. |
| [AccountPage.tsx](file:///d:/PROCODE/src/features/account/pages/AccountPage.tsx) | `onImport` triggers backup restoration | File Selector Upload (`file`) | Overwrites matching keys in local storage with contents of the backup JSON file. |

---

## 8. Authentication-Related Files

RecallHUB handles routing access control and session caching using client-side tokens.

1.  **[src/components/routing/ProtectedRoute.tsx](file:///d:/PROCODE/src/components/routing/ProtectedRoute.tsx):** Route Guard component. Intercepts navigation attempts on protected pages. If `isAuthenticated` is false and no session tokens are found in storage (`recallhub_session_token`/`procode_session_token`), it redirects to `/login`.
2.  **[src/store/authStore.ts](file:///d:/PROCODE/src/store/authStore.ts):** Global authentication store that exposes status flags, loading indicators, and account mutation properties.
3.  **[src/services/authService.ts](file:///d:/PROCODE/src/services/authService.ts):** Implements auth actions. Validates inputs, simulates server-side response delays, and manages session token caches in storage.
4.  **[src/features/auth/pages/LoginPage.tsx](file:///d:/PROCODE/src/features/auth/pages/LoginPage.tsx):** Login page.
5.  **[src/features/auth/pages/RegisterPage.tsx](file:///d:/PROCODE/src/features/auth/pages/RegisterPage.tsx):** User registration page.
6.  **[src/features/auth/pages/ForgotPasswordPage.tsx](file:///d:/PROCODE/src/features/auth/pages/ForgotPasswordPage.tsx):** Password recovery page.
7.  **[src/features/auth/components/OAuthButtons.tsx](file:///d:/PROCODE/src/features/auth/components/OAuthButtons.tsx):** Social authentication triggers (GitHub and Google OAuth simulations).

---

## 9. Upload & Import Features

There are three import utilities in RecallHUB:

### A. LeetCode Solution Import
*   **Path:** [src/features/import/pages/ImportPage.tsx](file:///d:/PROCODE/src/features/import/pages/ImportPage.tsx)
*   **Behavior:** 
    1.  User enters a LeetCode problem URL and code snippet.
    2.  The application validates the URL formatting, extracts the problem slug, and automatically detects the programming language standard.
    3.  A conflict check verifies if the problem was already imported. If so, a modal allows updating the existing record or creating a duplicate.
    4.  On import, the tool writes to storage:
        *   `ProblemImport` is saved to `recallhub_imports`.
        *   `Problem` details are initialized and saved via `problemService.upsertProblem`.
        *   `UserSolution` is saved via `solutionService.saveSolution`.
        *   `ProblemIntelligence` placeholders (analysis outlines, dummy related channels, similar questions) are created via `problemService.upsertIntelligence` to allow the user to immediately view the problem details in the vault.

### B. YouTube Course Playlist Import
*   **Path:** [src/features/learning/pages/LearningEnginePage.tsx](file:///d:/PROCODE/src/features/learning/pages/LearningEnginePage.tsx)
*   **Behavior:**
    1.  User submits a YouTube Playlist URL.
    2.  `playlistProvider` validates the URL against a registry of mocked tracks.
    3.  If found, it returns the playlist metadata and video listings, generating a unique track ID.
    4.  The new track is saved in `recallhub_learning_tracks` in localStorage.

### C. Workspace Settings & Data Backup Import
*   **Path:** [src/features/account/pages/AccountPage.tsx](file:///d:/PROCODE/src/features/account/pages/AccountPage.tsx)
*   **Behavior:**
    1.  User uploads a JSON backup file previously downloaded from the application.
    2.  A `FileReader` parses the file content and confirms it contains valid `recallhub_` or `procode_` keys.
    3.  If valid, it overwrites active local storage keys and reloads the application.

---

## 10. Components Requiring Backend Integration

RecallHUB is designed as a local-first frontend sandbox that relies heavily on localStorage. To scale, enable multi-device sync, and support dynamic AI analysis, the following components require backend integrations:

### A. Core Authentication Sync
*   **Target Files:** [src/services/authService.ts](file:///d:/PROCODE/src/services/authService.ts) and [src/store/authStore.ts](file:///d:/PROCODE/src/store/authStore.ts)
*   **Current Setup:** Uses dummy delay utilities and mock local tokens.
*   **Required Changes:** Integrate true OAuth flows (Google, GitHub) and email-password verification via server endpoints (e.g. Express, Firebase Auth).

### B. Problem catalog synchronization & search
*   **Target Files:** [src/services/problemService.ts](file:///d:/PROCODE/src/services/problemService.ts) (specifically `listProblems`)
*   **Current Setup:** Synchronizes with hardcoded seeds in local memory.
*   **Required Changes:** Fetch canonical coding challenges from a central database rather than relying on client-side hardcoded static files.

### C. Dynamic AI Intelligence Generation
*   **Target Files:** [src/services/problemService.ts](file:///d:/PROCODE/src/services/problemService.ts) (specifically `regenerateProblemIntelligence`)
*   **Current Setup:** Returns duplicate mock statements.
*   **Required Changes:** Implement real-time AI generation of code breakdowns, complexity metrics, and interview tips by calling an LLM endpoint on the backend.

### D. User Solution Submissions & Progress Sync
*   **Target Files:** [src/services/solutionService.ts](file:///d:/PROCODE/src/services/solutionService.ts) and [src/services/vaultProgressService.ts](file:///d:/PROCODE/src/services/vaultProgressService.ts)
*   **Current Setup:** Strictly local updates inside storage.
*   **Required Changes:** Persist user code submissions, logic reviews, and memory test attempts in a remote relational database.

### E. Sandbox Compilation Engine
*   **Target Files:** [src/features/playground/pages/PlaygroundPage.tsx](file:///d:/PROCODE/src/features/playground/pages/PlaygroundPage.tsx) (specifically `handleRunCode`)
*   **Current Setup:** Hardcoded delays outputting standard browser strings.
*   **Required Changes:** Connect the sandbox console to a remote containerized execution runtime (or compile WASM libraries locally) to compile and run code snippets.

### F. Learning Engine Playlist Fetching
*   **Target Files:** [src/features/learning/providers/playlistProvider.ts](file:///d:/PROCODE/src/features/learning/providers/playlistProvider.ts)
*   **Current Setup:** Matches URLs against three static mocked tracks, throwing errors for other playlist links.
*   **Required Changes:** Integrate a backend scraper or call the official YouTube API to fetch real playlists dynamically.
