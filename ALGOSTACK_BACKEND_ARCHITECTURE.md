# AlgoStack Backend Architecture & Design Document

This document serves as the official, production-ready backend architecture blueprint and database design for **AlgoStack**, an AI-powered developer learning platform.

The architecture outlined below is designed for a robust SaaS environment using **Node.js, Express, TypeScript, Prisma ORM, and PostgreSQL (Supabase)**. It provides multi-tenant security, API contracts that seamlessly match the existing frontend, and clean scaling pathways for future features.

---

## 1. Folder Structure

The backend follows an **N-Tier Layered Architecture** with a clear separation of concerns (Presentation, Business Logic, and Data Access). This modular layout decouples HTTP routers from the underlying database operations, ensuring that the system is easily testable and maintainable.

```text
backend/
├── prisma/                 # Prisma configurations and database migrations
│   ├── schema.prisma       # Canonical PostgreSQL database schema definitions
│   └── seed.ts             # Seed script populating default problem sets & flashcards
├── src/
│   ├── config/             # Environment, database client, and third-party setups
│   │   ├── database.ts     # Instantiates Prisma Client with middleware hooks
│   │   └── env.ts          # Zod validation schema for environment variables
│   ├── constants/          # Application-wide read-only values (HTTP status codes, errors)
│   ├── controllers/        # Presentation Layer: parses HTTP requests, calls service methods
│   │   ├── auth.controller.ts
│   │   ├── problem.controller.ts
│   │   ├── learning.controller.ts
│   │   ├── playground.controller.ts
│   │   └── account.controller.ts
│   ├── services/           # Business Logic Layer: transaction limits, external APIs, AI integration
│   │   ├── auth.service.ts
│   │   ├── problem.service.ts
│   │   ├── learning.service.ts
│   │   ├── playground.service.ts
│   │   └── ai.service.ts
│   ├── repositories/       # Data Access Layer: direct CRUD queries using Prisma Client
│   │   ├── user.repository.ts
│   │   ├── problem.repository.ts
│   │   ├── progress.repository.ts
│   │   └── playground.repository.ts
│   ├── middleware/         # Express pipeline intercepts (auth, parsing, logging, safety)
│   │   ├── auth.middleware.ts       # Validates JWT tokens and attaches user claims
│   │   ├── error.middleware.ts      # Catches exceptions and returns standardized error payloads
│   │   ├── logging.middleware.ts    # Pinot-based request logger
│   │   ├── rateLimiter.middleware.ts# Route-based traffic throttling
│   │   └── validate.middleware.ts   # Zod validation runner
│   ├── routes/             # Presentation Route mappings
│   │   ├── index.ts        # Primary root router
│   │   ├── auth.routes.ts
│   │   ├── problem.routes.ts
│   │   ├── learning.routes.ts
│   │   ├── playground.routes.ts
│   │   └── account.routes.ts
│   ├── validators/         # Input Validation: Zod schemas for API body, query, and params
│   │   ├── auth.validator.ts
│   │   ├── problem.validator.ts
│   │   ├── learning.validator.ts
│   │   └── playground.validator.ts
│   ├── utils/              # Cryptographic helpers, token signers, formatters
│   │   ├── crypto.ts       # bcrypt hashing and token generation
│   │   └── logger.ts       # Pino wrapper
│   ├── types/              # TypeScript namespace declarations and Express request overrides
│   │   └── express.d.ts    # Appends user context payload to Express Request interface
│   ├── lib/                # Configured external clients
│   │   ├── youtube.ts      # Youtube API client
│   │   └── gemini.ts       # Gemini AI API interface (Google SDK)
│   ├── app.ts              # Express application configuration and middleware attachment
│   └── server.ts           # Runs HTTP listener on specified port
```

---

## 2. Database Design

The relational model utilizes **PostgreSQL** (hosted via Supabase) mapped via **Prisma ORM**.
Primary keys for user-generated resources use **UUID v4** to secure routes against enumeration attacks. Static system data (Problems, FlashcardDecks, Flashcards) utilize natural keys matching LeetCode slugs or predefined keys to align with the frontend seeds.

> [!IMPORTANT]
> **Multi-Tenant Data Separation Strategy:**
> To separate global LeetCode problems (available to all users) from user-imported/custom problems, we utilize a single `Problems` table with a nullable `user_id` field.
> - If `user_id IS NULL`: The problem is a global, system-level seeded challenge.
> - If `user_id IS NOT NULL`: The problem is custom-imported by a specific user.
> All progress status data (e.g. `status` such as Solved, In Progress) resides in `VaultProgress` per user to prevent global problems from having a single static state.

---

### Table 1: Users
*   **Purpose:** Stores credentials, profile data, and identity provider records.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Unique user identifier. |
    | `name` | `VARCHAR(100)` | No | - | - | User display name. |
    | `email` | `VARCHAR(255)` | No | - | - | Unique login email. |
    | `password_hash` | `VARCHAR(255)` | Yes | - | `NULL` | Pass hash (null for OAuth users). |
    | `avatar_url` | `VARCHAR(2048)`| Yes | - | `NULL` | Profile picture web URL. |
    | `provider` | `AuthProvider` | No | - | `'email'` | OAuth or Password sign-in type. |
    | `created_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Registration timestamp. |
    | `updated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Profile last-updated timestamp. |
*   **Indexes:**
    *   `idx_users_email` (B-Tree) on `email` (forces quick lookup).
*   **Unique Constraints:**
    *   `uq_users_email` on `email`.
*   **Cascade Rules:** N/A

---

### Table 2: UserSettings
*   **Purpose:** Configuration data and visual defaults for the coding workspace.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Unique settings record ID. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | Reference to user owner. |
    | `theme` | `Theme` | No | - | `'system'` | Interface color scheme preference. |
    | `default_language` | `VaultLanguage`| No | - | `'cpp'` | Code editor primary language. |
    | `font_size` | `INTEGER` | No | - | `14` | Monaco editor font size in pixels. |
    | `tab_size` | `INTEGER` | No | - | `4` | Tab indentation width. |
    | `word_wrap` | `WordWrap` | No | - | `'on'` | Toggle soft wrap in code textareas. |
    | `daily_goal` | `INTEGER` | No | - | `3` | Target problems solved per day. |
    | `default_difficulty`| `DefaultDifficulty`| No | -| `'Mixed'` | Filtering preference in Vault page. |
    | `flashcard_language`| `VaultLanguage`| No | - | `'cpp'` | Coding language displayed on cards. |
    | `created_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Settings creation timestamp. |
    | `updated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Settings update timestamp. |
*   **Indexes:**
    *   `idx_usersettings_user_id` (B-Tree) on `user_id`.
*   **Unique Constraints:**
    *   `uq_usersettings_user_id` on `user_id` (enforces strict 1:1 user settings).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id` (wipes settings when user is deleted).

---

### Table 3: Problems
*   **Purpose:** Catalog of global system-seeded challenges and custom user-imported problems.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `VARCHAR(255)` | No | PK | - | Custom string (e.g. slug `'two-sum'`). |
    | `user_id` | `UUID` | Yes | FK references `Users(id)` | `NULL` | Owner identifier (custom imports only). |
    | `slug` | `VARCHAR(255)` | No | - | - | URL-friendly LeetCode identifier. |
    | `title` | `VARCHAR(255)` | No | - | - | Problem title. |
    | `difficulty` | `Difficulty` | No | - | - | Challenge complexity (Easy/Med/Hard). |
    | `tags` | `VARCHAR(100)[]` | No | - | `'{}'` | String tags array (e.g. `['array', 'hash-table']`). |
    | `acceptance_rate` | `NUMERIC(5,2)` | No | - | `0.00` | Percentage of accepted attempts. |
    | `description` | `TEXT` | No | - | - | LeetCode markdown description. |
    | `constraints` | `TEXT[]` | No | - | `'{}'` | Problem constraints array. |
    | `related_problem_ids`| `VARCHAR(255)[]`| No | - | `'{}'` | Slugs referencing related Problems. |
    | `source_url` | `VARCHAR(2048)`| No | - | - | Original challenge web link. |
    | `created_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Record creation timestamp. |
    | `updated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Record modification timestamp. |
*   **Indexes:**
    *   `idx_problems_slug` (B-Tree) on `slug`.
    *   `idx_problems_user_id` (B-Tree) on `user_id` (filters custom user problems).
    *   `idx_problems_tags` (GIN) on `tags` (efficient array keyword indexing).
*   **Unique Constraints:**
    *   `uq_problems_slug_user_id` on `slug, user_id` (supports duplicates across separate accounts, but ensures unique slugs per user or system).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id` (removes custom problems when user deletes account).

---

### Table 4: ProblemImports
*   **Purpose:** Log of import attempts, status tracking, and conflict auditing.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Audit record primary key. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User triggering the import. |
    | `url` | `VARCHAR(2048)`| No | - | - | Source URL imported. |
    | `slug` | `VARCHAR(255)` | No | - | - | Problem slug extracted. |
    | `title` | `VARCHAR(255)` | No | - | - | Title extracted. |
    | `language` | `VARCHAR(50)` | No | - | - | Code language submitted (e.g. `'python'`). |
    | `code` | `TEXT` | No | - | - | Source code parsed. |
    | `notes` | `TEXT` | Yes | - | `NULL` | Accompanying notes parsed. |
    | `tags` | `VARCHAR(100)[]` | No | - | `'{}'` | Tags array parsed. |
    | `difficulty` | `VARCHAR(50)` | No | - | - | Parsed difficulty text. |
    | `status` | `ImportStatus` | No | - | `'Imported'` | Processing pipeline status state. |
    | `version` | `INTEGER` | No | - | `1` | Incrementing version number. |
    | `imported_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp imported. |
    | `last_edited` | `TIMESTAMPTZ` | No | - | `NOW()` | Last modification of import config. |
*   **Indexes:**
    *   `idx_imports_user_id` (B-Tree) on `user_id`.
    *   `idx_imports_slug` (B-Tree) on `slug`.
*   **Unique Constraints:** N/A
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.

---

### Table 5: UserSolutions
*   **Purpose:** Persists historical and final user solutions submitted for vault problems.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Submission unique ID. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User owner. |
    | `problem_id` | `VARCHAR(255)` | No | FK references `Problems(id)`| - | Reference to targeted problem. |
    | `source_code` | `TEXT` | No | - | - | Written solution code block. |
    | `language` | `CodeLanguage` | No | - | - | Coding language type. |
    | `submission_date`| `TIMESTAMPTZ` | No | - | `NOW()` | Date of code submission. |
    | `imported_from_leetcode`| `BOOLEAN`| No | - | `false` | True if scraped directly from LeetCode. |
    | `created_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp created. |
    | `updated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp modified. |
*   **Indexes:**
    *   `idx_solutions_user_problem` (B-Tree) on `user_id, problem_id` (tracks personal history).
*   **Unique Constraints:** N/A
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.
    *   `ON DELETE CASCADE` on `problem_id`.

---

### Table 6: ProblemIntelligence
*   **Purpose:** Caches AI generated insights, code structures, and YouTube study playlists.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Intelligence primary key. |
    | `problem_id` | `VARCHAR(255)` | No | FK references `Problems(id)`| - | Relates to target challenge. |
    | `generated_by` | `GeneratedBy` | No | - | `'seed'` | Source of generation (static seed or Gemini AI). |
    | `generated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timing of generation. |
    | `cache_key` | `VARCHAR(255)` | No | - | - | Calculated version hash. |
    | `stale` | `BOOLEAN` | No | - | `false` | If true, triggers AI update on visit. |
    | `core_idea_pattern`| `VARCHAR(255)`| No | - | - | Dominant pattern (e.g. `'Two Pointers'`). |
    | `core_idea_intuition`| `TEXT` | No | - | - | Problem logic reasoning explanation. |
    | `core_idea_key_insight`| `TEXT` | No | - | - | Breakthrough pivot insight. |
    | `solution_hub` | `JSONB` | No | - | - | Time/space complexity and algorithms for Brute/Better/Optimal steps. |
    | `common_mistakes`| `TEXT[]` | No | - | `'{}'` | Array of classic logic errors. |
    | `interview_tips` | `TEXT[]` | No | - | `'{}'` | Array of conversation topics. |
    | `youtube_videos` | `JSONB` | No | - | `'[]'` | List of reference tutorial videos. |
    | `similar_questions`| `JSONB` | No | - | `'[]'` | Slugs and details of related challenges. |
*   **Indexes:**
    *   `idx_intel_problem_id` (B-Tree) on `problem_id`.
*   **Unique Constraints:**
    *   `uq_intel_problem_id` on `problem_id` (1:1 cache per problem).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `problem_id`.

---

### Table 7: Notes
*   **Purpose:** Stores user-written reflections ('personal' or 'future-me') for active challenges.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Notes identifier. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User author. |
    | `problem_id` | `VARCHAR(255)` | No | FK references `Problems(id)`| - | Reference to problem. |
    | `type` | `NoteType` | No | - | - | Category (personal vs future_me). |
    | `body` | `TEXT` | No | - | - | Markdown contents. |
    | `created_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp created. |
    | `updated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Last edited timestamp. |
*   **Indexes:**
    *   `idx_notes_user_problem` (B-Tree) on `user_id, problem_id`.
*   **Unique Constraints:**
    *   `uq_notes_user_problem_type` on `user_id, problem_id, type` (ensures max 1 note of each type per user/problem).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.
    *   `ON DELETE CASCADE` on `problem_id`.

---

### Table 8: VaultProgress
*   **Purpose:** Tracks checklist steps of user mastery and current status per problem.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Record unique identifier. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User owner. |
    | `problem_id` | `VARCHAR(255)` | No | FK references `Problems(id)`| - | Relates to target challenge. |
    | `status` | `ProblemStatus`| No | - | `'Not_Started'` | User-specific tracking status. |
    | `language` | `VaultLanguage`| No | - | `'cpp'` | Target language code configured. |
    | `problem_review` | `BOOLEAN` | No | - | `false` | Checklist item: read instructions. |
    | `logic_review` | `BOOLEAN` | No | - | `false` | Checklist item: verified complexities. |
    | `remembering_test`| `BOOLEAN` | No | - | `false` | Checklist item: passed syntax test. |
    | `notes_added` | `BOOLEAN` | No | - | `false` | Checklist item: added personal notes. |
    | `test_draft_code`| `TEXT` | Yes | - | `NULL` | Code block saved in remembering editor. |
    | `test_duration_seconds`| `INTEGER`| Yes | - | `NULL` | Seconds spent on remembering test. |
    | `test_completed_at`| `TIMESTAMPTZ`| Yes | - | `NULL` | Timestamp of successful remembering run. |
    | `updated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Last modified timestamp. |
*   **Indexes:**
    *   `idx_progress_user_id` (B-Tree) on `user_id`.
    *   `idx_progress_user_problem` (B-Tree) on `user_id, problem_id`.
*   **Unique Constraints:**
    *   `uq_progress_user_problem` on `user_id, problem_id` (1 status tracker per user/problem).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.
    *   `ON DELETE CASCADE` on `problem_id`.

---

### Table 9: RememberingAttempts
*   **Purpose:** Historical log of remembering code tests for user analytics and dashboard timeline tracking.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Attempt unique ID. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User owner. |
    | `problem_id` | `VARCHAR(255)` | No | FK references `Problems(id)`| - | Relates to target challenge. |
    | `code` | `TEXT` | No | - | - | Submission code block code snippet. |
    | `language` | `VaultLanguage`| No | - | - | Coding language configuration used. |
    | `duration_seconds`| `INTEGER` | No | - | - | Total duration spent writing code. |
    | `completed_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp completed. |
*   **Indexes:**
    *   `idx_attempts_user_problem` (B-Tree) on `user_id, problem_id`.
*   **Unique Constraints:** N/A
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.
    *   `ON DELETE CASCADE` on `problem_id`.

---

### Table 10: FlashcardDecks
*   **Purpose:** Static/Seed containers categorizing flashcards into core DSA topics.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `VARCHAR(255)` | No | PK | - | Deck unique ID (e.g. `'arrays'`). |
    | `name` | `VARCHAR(255)` | No | - | - | Category title. |
    | `icon_name` | `VARCHAR(100)` | No | - | - | Lucide icon identifier slug. |
    | `created_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Deck creation timestamp. |
*   **Indexes:** N/A
*   **Unique Constraints:** N/A
*   **Cascade Rules:** N/A

---

### Table 11: Flashcards
*   **Purpose:** Individual system cards mapping logic details, complexities, and code references.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `VARCHAR(255)` | No | PK | - | Unique system card ID. |
    | `deck_id` | `VARCHAR(255)` | No | FK references `FlashcardDecks(id)`| - | Relates card to parent deck. |
    | `problem_id` | `VARCHAR(255)` | Yes | FK references `Problems(id)`| `NULL` | Optional link to standard problem. |
    | `question` | `TEXT` | No | - | - | Front-of-card query. |
    | `answer` | `TEXT` | No | - | - | Back-of-card algorithmic details. |
    | `time_complexity`| `VARCHAR(50)` | No | - | - | Big-O time (e.g. `O(N log N)`). |
    | `space_complexity`| `VARCHAR(50)`| No | - | - | Big-O space (e.g. `O(N)`). |
    | `code_snippets` | `JSONB` | No | - | `'{}'` | Code examples mapped across languages. |
*   **Indexes:**
    *   `idx_flashcards_deck_id` (B-Tree) on `deck_id`.
    *   `idx_flashcards_problem_id` (B-Tree) on `problem_id`.
*   **Unique Constraints:** N/A
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `deck_id`.
    *   `ON DELETE SET NULL` on `problem_id`.

---

### Table 12: LearningTracks
*   **Purpose:** Tracks imported YouTube Playlists mapped to users.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Playlist track ID. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User owner. |
    | `playlist_url` | `VARCHAR(2048)`| No | - | - | YouTube playlist source link. |
    | `title` | `VARCHAR(255)` | No | - | - | Track title. |
    | `thumbnail_url`| `VARCHAR(2048)`| No | - | - | Image web link. |
    | `total_videos` | `INTEGER` | No | - | - | Count of videos in track. |
    | `imported_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp track imported. |
    | `last_video_id`| `VARCHAR(255)` | Yes | - | `NULL` | ID of the last watched video. |
    | `notes` | `TEXT` | Yes | - | `NULL` | Video tracker global notes. |
*   **Indexes:**
    *   `idx_tracks_user_id` (B-Tree) on `user_id`.
*   **Unique Constraints:** N/A
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.

---

### Table 13: TrackVideos
*   **Purpose:** Sequence steps inside learning track playlist tracks.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Video track step ID. |
    | `track_id` | `UUID` | No | FK references `LearningTracks(id)`| - | Relates video to track. |
    | `youtube_video_id`| `VARCHAR(255)`| No | - | - | YouTube API video ID. |
    | `title` | `VARCHAR(255)` | No | - | - | Video title. |
    | `url` | `VARCHAR(2048)`| No | - | - | Video link. |
    | `status` | `VideoStatus` | No | - | `'Not Started'` | Video completion status. |
    | `duration` | `VARCHAR(50)` | Yes | - | `NULL` | Formatted string (e.g. `'14:32'`). |
    | `playlist_context_url`| `VARCHAR(2048)`| No| -| -| Context playlist URL. |
    | `sequence` | `INTEGER` | No | - | - | Ordering index position. |
*   **Indexes:**
    *   `idx_trackvideos_track_id` (B-Tree) on `track_id`.
*   **Unique Constraints:**
    *   `uq_trackvideos_track_video` on `track_id, youtube_video_id` (prevents duplicates).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `track_id`.

---

### Table 14: Playgrounds
*   **Purpose:** User's custom saved sandboxed coding playgrounds.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Playground workspace ID. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User owner. |
    | `title` | `VARCHAR(255)` | No | - | - | Script title. |
    | `language` | `VaultLanguage`| No | - | `'cpp'` | Language setting. |
    | `code` | `TEXT` | No | - | `''` | Monaco code content. |
    | `input` | `TEXT` | No | - | `''` | Sandbox input parameters. |
    | `created_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp created. |
    | `updated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp updated. |
*   **Indexes:**
    *   `idx_playgrounds_user_id` (B-Tree) on `user_id`.
*   **Unique Constraints:** N/A
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.

---

### Table 15: DashboardStatistics
*   **Purpose:** High-performance analytical cache for user statistics, streak validation, and achievements.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Metric identifier. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User owner. |
    | `solved_count` | `INTEGER` | No | - | `0` | Calculated count of solved challenges. |
    | `revision_due_count`| `INTEGER`| No | - | `0` | Spaced repetition counts due. |
    | `current_streak` | `INTEGER` | No | - | `0` | Active consecutive days learned. |
    | `best_streak` | `INTEGER` | No | - | `0` | Peak historic streak count. |
    | `weekly_progress`| `BOOLEAN[]` | No | - | `ARRAY[F,F,F,F,F,F,F]` | Mon-Sun checklist array (length 7). |
    | `mastery_percentage`| `INTEGER`| No | - | `0` | Score based on difficulties solved. |
    | `total_study_seconds`| `BIGINT` | No | - | `0` | Focus timer seconds accumulated. |
    | `last_activity_date`| `DATE` | Yes | - | `NULL` | Last day user performed active work. |
    | `updated_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Time metrics cache updated. |
*   **Indexes:**
    *   `idx_stats_user_id` (B-Tree) on `user_id`.
*   **Unique Constraints:**
    *   `uq_stats_user_id` on `user_id` (strict 1:1 status per user).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.

---

### Table 16: RefreshTokens
*   **Purpose:** Cryptographic tracking hashes powering security token rotations and device sessions.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Token record key. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | Authenticated user. |
    | `token_hash` | `VARCHAR(255)` | No | - | - | SHA-256 hashed signature of token. |
    | `expires_at` | `TIMESTAMPTZ` | No | - | - | Hard token expiry time. |
    | `created_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp token issued. |
    | `revoked` | `BOOLEAN` | No | - | `false` | Flag to invalidate session immediately. |
*   **Indexes:**
    *   `idx_refreshtokens_hash` (B-Tree) on `token_hash`.
    *   `idx_refreshtokens_user` (B-Tree) on `user_id`.
*   **Unique Constraints:**
    *   `uq_refreshtokens_hash` on `token_hash` (prevents collisions).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.

---

### Table 17: LearningAchievements
*   **Purpose:** Persists unlocked user achievements to avoid client-side recalculations.
*   **Columns:**
    | Column Name | Data Type | Nullable | Primary/Foreign Key | Default Value | Description |
    | :--- | :--- | :--- | :--- | :--- | :--- |
    | `id` | `UUID` | No | PK | `gen_random_uuid()` | Unlock instance unique ID. |
    | `user_id` | `UUID` | No | FK references `Users(id)` | - | User owner. |
    | `achievement_key`| `VARCHAR(100)`| No | - | - | Achievement key (e.g. `'streak-7'`). |
    | `unlocked_at` | `TIMESTAMPTZ` | No | - | `NOW()` | Timestamp achievement unlocked. |
*   **Indexes:**
    *   `idx_achievements_user` (B-Tree) on `user_id`.
*   **Unique Constraints:**
    *   `uq_user_achievement` on `user_id, achievement_key` (enforces single unlock record).
*   **Cascade Rules:**
    *   `ON DELETE CASCADE` on `user_id`.

---

## 3. Relationships

The relational architecture model maps the entity dependency flow as follows:

```mermaid
erDiagram
    Users ||--|| UserSettings : "configures (1:1)"
    Users ||--|| DashboardStatistics : "aggregates (1:1)"
    Users ||--o{ RefreshTokens : "owns (1:N)"
    Users ||--o{ ProblemImports : "executes (1:N)"
    Users ||--o{ UserSolutions : "creates (1:N)"
    Users ||--o{ Notes : "authors (1:N)"
    Users ||--o{ VaultProgress : "updates (1:N)"
    Users ||--o{ RememberingAttempts : "submits (1:N)"
    Users ||--o{ LearningTracks : "subscribes (1:N)"
    Users ||--o{ Playgrounds : "saves (1:N)"
    Users ||--o{ LearningAchievements : "unlocks (1:N)"
    Users ||--o{ Problems : "imports (1:N)"

    Problems ||--o{ UserSolutions : "collects (1:N)"
    Problems ||--|| ProblemIntelligence : "details (1:1)"
    Problems ||--o{ Notes : "references (1:N)"
    Problems ||--o{ VaultProgress : "indexes (1:N)"
    Problems ||--o{ RememberingAttempts : "logs (1:N)"
    Problems ||--o{ Flashcards : "points (1:N)"

    FlashcardDecks ||--o{ Flashcards : "contains (1:N)"
    LearningTracks ||--o{ TrackVideos : "schedules (1:N)"
```

### Relational Mapping Descriptions

1.  **Users ➔ UserSettings / DashboardStatistics:** Tight 1:1 maps. Setting up user creation automatically instantiates default settings records and 0-initialized stats blocks through database trigger transactions.
2.  **Problems ➔ ProblemIntelligence:** Tight 1:1. Each coding challenge holds a single AI breakdown block. Seeded algorithms insert this alongside, whereas custom-imported scripts create it lazily on the first fetch.
3.  **Users ➔ Problems (N:M Relationship):** Resolved via individual link tables that track independent properties:
    *   `VaultProgress` (checklists and completion status per problem/user pair).
    *   `Notes` (personal reflections).
    *   `UserSolutions` (source code submissions).
    *   `RememberingAttempts` (historical test logs).
4.  **LearningTracks ➔ TrackVideos:** 1:N structure. A user can import the same playlist, generating duplicate TrackVideo steps specific to their account track context, avoiding completion conflicts.

---

## 4. Prisma Enums

The following Prisma Enums guarantee strict data integrity at the database level:

```prisma
enum AuthProvider {
  email
  github
  google
}

enum Theme {
  light
  dark
  system
}

enum VaultLanguage {
  cpp
  python
  c
  java
}

enum WordWrap {
  on
  off
}

enum DefaultDifficulty {
  Mixed
  Easy
  Medium
  Hard
}

enum Difficulty {
  Easy
  Medium
  Hard
}

enum ProblemStatus {
  Draft
  Not_Started   @map("Not Started")
  In_Progress   @map("In Progress")
  Solved
  Needs_Review  @map("Needs Review")
}

enum CodeLanguage {
  Python
  Java
  Cpp           @map("C++")
  JavaScript
}

enum ImportStatus {
  Imported
  Processing
  Generated
  Failed
}

enum NoteType {
  personal
  future_me     @map("future-me")
}

enum VideoStatus {
  Not_Started   @map("Not Started")
  In_Progress   @map("In Progress")
  Completed
}

enum GeneratedBy {
  seed
  ai
}
```

---

## 5. Authentication Architecture

AlgoStack employs a stateless JWT architecture paired with stateful Refresh Token tracking. This ensures security and allows for session control and revocation.

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client App
    participant API as Express API
    participant DB as Supabase DB

    Note over Client, API: JWT Token Rotation Flow
    Client->>API: POST /api/auth/refresh (HTTPOnly Cookie: refreshToken)
    API->>DB: Query RefreshTokens WHERE token_hash = hashed(token)
    DB-->>API: Return Token Record (User, Revoked, ExpiresAt)
    
    alt Token is Expired or Revoked
        API-->>Client: 401 Unauthorized (Clear Cookie)
    else Token is Valid (Rotation)
        API->>DB: Mark old refreshToken as revoked = true
        API->>DB: Insert new refreshToken record
        API-->>Client: Set HttpOnly Cookie (new refreshToken), Response Body: new accessToken (JWT)
    end
```

### A. JWT Rotation Protocol
*   **Access Token:** 15-minute lifespan. Contains user metadata (`userId`, `name`, `email`). Sent in the HTTP response JSON body. Clients store this token in memory (Zustand state) and attach it via the `Authorization: Bearer <token>` header.
*   **Refresh Token:** 7-day lifespan. Signed cryptographically, hashed using SHA-256 on the backend, and saved to `RefreshTokens`. Sent to the client as an `HttpOnly`, `Secure`, `SameSite=Strict` cookie, protecting it against XSS theft.

### B. Rotation & Reuse Prevention (Security Safeguards)
1.  When a client requests a new access token, they must present their active refresh token cookie via `/api/auth/refresh`.
2.  The backend verifies the token and hashes it to query the database.
3.  If the token is valid, the backend marks it as **revoked** (or deletes it) and generates a new token pair.
4.  **Token Reuse Detection:** If the database indicates that the incoming refresh token has already been marked as `revoked`, the backend treats it as a security breach. It immediately invalidates **all** active refresh tokens in the user's token family (wiping active sessions for that user ID) and returns a `401 Unauthorized` response, forcing a complete log-in.

### C. OAuth Callback Flow (Google & GitHub)
1.  The client app initiates login by redirecting the user to `/api/auth/oauth/:provider`.
2.  The backend generates a secure state parameter (preventing CSRF), caches it, and redirects the client to the OAuth provider's consent page.
3.  The user authenticates and is redirected back to `/api/auth/oauth/:provider/callback` with an authorization code.
4.  The backend exchanges the code for user profile details (email, name, avatar) directly with the provider's API.
5.  **Account Provisioning:** The backend checks the `Users` table by email:
    *   If the user exists, it updates their `avatar_url` and proceeds.
    *   If the user does not exist, it creates a new record (`provider` set to `google` or `github`, `password_hash` set to `NULL`).
6.  The backend issues the initial JWT access token and refresh token, redirects the client to the frontend dashboard, and attaches the session credentials.

### D. Password Reset Flow
1.  **Request:** The user submits their email to `/api/auth/forgot-password`.
2.  **Verification & Generation:** If the email is registered, the system creates a high-entropy string (using `crypto.randomBytes(32)`), hashes it using SHA-256, and stores it in the database with a 1-hour expiry.
3.  **Delivery:** The backend sends a reset link to the user's email containing the plain-text token.
4.  **Reset:** The user submits their new password and the token to `/api/auth/reset-password`. The backend hashes the token, matches it against the database, verifies that it hasn't expired, updates the user's password hash, and deletes the token.

---

## 6. API Endpoint Inventory

The API endpoints correspond to the operations used by the frontend services.

### A. Authentication Module (`/api/auth`)
*   `POST /register`
    *   *Auth:* Public
    *   *Request Body:* `{ name, email, password }`
    *   *Response (201):* `{ success: true, data: { user: { id, name, email }, accessToken } }`
*   `POST /login`
    *   *Auth:* Public
    *   *Request Body:* `{ email, password }`
    *   *Response (200):* `{ success: true, data: { user: { id, name, email, avatarUrl }, accessToken } }`
*   `POST /logout`
    *   *Auth:* Private (Header Token)
    *   *Request Body:* None
    *   *Response (200):* `{ success: true, message: "Logged out successfully" }` (Clears cookies).
*   `POST /refresh`
    *   *Auth:* Public (Cookie-based validation)
    *   *Request Body:* None
    *   *Response (200):* `{ success: true, data: { accessToken } }`
*   `POST /forgot-password`
    *   *Auth:* Public
    *   *Request Body:* `{ email }`
    *   *Response (200):* `{ success: true, message: "Password reset link sent to your email" }`
*   `POST /reset-password`
    *   *Auth:* Public
    *   *Request Body:* `{ token, password }`
    *   *Response (200):* `{ success: true, message: "Password updated successfully" }`

---

### B. Problem & Vault Module (`/api/problems`)
*   `GET /`
    *   *Auth:* Private
    *   *Query Parameters:* `page`, `limit`, `search`, `difficulty`, `tag`
    *   *Response (200):* `{ success: true, data: { problems: [ { id, title, slug, difficulty, tags, status, acceptanceRate } ], pagination: { total, pages } } }`
*   `GET /:problemId`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { problem: { id, title, slug, difficulty, tags, description, constraints, relatedProblemIds, sourceUrl, status } } }`
*   `POST /`
    *   *Auth:* Private (Custom user-created problems)
    *   *Request Body:* `{ slug, title, difficulty, description, tags, constraints }`
    *   *Response (201):* `{ success: true, data: { problem: { id, title } } }`
*   `PUT /:problemId`
    *   *Auth:* Private
    *   *Request Body:* `{ title, difficulty, description, tags, constraints }`
    *   *Response (200):* `{ success: true, data: { problem } }`
*   `GET /:problemId/intelligence`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { intelligence: { coreIdea, solutionHub, commonMistakes, interviewTips, youtubeVideos, similarQuestions } } }`
*   `POST /:problemId/intelligence/regenerate`
    *   *Auth:* Private (Triggers AI regeneration)
    *   *Response (200):* `{ success: true, data: { intelligence } }`
*   `POST /import`
    *   *Auth:* Private
    *   *Request Body:* `{ url, code, notes, resolveConflict: 'new' | 'update' }`
    *   *Response (200):* `{ success: true, data: { problemId, slug } }`

---

### C. Vault Progress & Tests Module (`/api/problems/:problemId/vault-progress`)
*   `GET /`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { progress: { problemId, language, problemReview, logicReview, rememberingTest, notesAdded, testDraftCode, testCompletedAt } } }`
*   `PUT /`
    *   *Auth:* Private
    *   *Request Body:* `{ status, language, problemReview, logicReview, rememberingTest, notesAdded, testDraftCode }`
    *   *Response (200):* `{ success: true, data: { progress } }`
*   `POST /remembering-test`
    *   *Auth:* Private
    *   *Request Body:* `{ code, language, durationSeconds }`
    *   *Response (201):* `{ success: true, data: { attempt: { id, completedAt }, progress } }`
*   `GET /remembering-test/attempts`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { attempts: [ { id, language, durationSeconds, completedAt } ] } }`

---

### D. Solutions Module (`/api/problems/:problemId/solutions`)
*   `GET /`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { solutions: [ { id, sourceCode, language, submissionDate, importedFromLeetcode } ] } }`
*   `POST /`
    *   *Auth:* Private
    *   *Request Body:* `{ sourceCode, language, importedFromLeetcode }`
    *   *Response (201):* `{ success: true, data: { solution } }`

---

### E. Notes Module (`/api/problems/:problemId/notes`)
*   `GET /`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { notes: [ { id, type, body, updatedAt } ] } }`
*   `POST /`
    *   *Auth:* Private
    *   *Request Body:* `{ type: 'personal' | 'future-me', body }`
    *   *Response (200):* `{ success: true, data: { note } }`

---

### F. Learning Engine Module (`/api/learning`)
*   `GET /tracks`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { tracks: [ { id, title, thumbnailUrl, totalVideos, importedAt } ] } }`
*   `POST /tracks`
    *   *Auth:* Private
    *   *Request Body:* `{ playlistUrl }`
    *   *Response (201):* `{ success: true, data: { track: { id, title } } }`
*   `GET /tracks/:trackId`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { track: { id, title, videos: [ { id, title, status, duration } ], lastVideoId, notes } } }`
*   `DELETE /tracks/:trackId`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, message: "Track deleted successfully" }`
*   `PUT /tracks/:trackId/notes`
    *   *Auth:* Private
    *   *Request Body:* `{ notes }`
    *   *Response (200):* `{ success: true, data: { notes } }`
*   `PUT /tracks/:trackId/videos/:videoId/status`
    *   *Auth:* Private
    *   *Request Body:* `{ status: 'Not Started' | 'In Progress' | 'Completed' }`
    *   *Response (200):* `{ success: true, data: { video } }`
*   `GET /stats`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { stats: { todaySeconds, weeklySeconds, totalHours } } }`
*   `POST /stats/time`
    *   *Auth:* Private
    *   *Request Body:* `{ additionalSeconds }`
    *   *Response (200):* `{ success: true, data: { stats } }`
*   `GET /achievements`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { achievements: [ { key, unlockedAt } ] } }`

---

### G. Playground Module (`/api/playgrounds`)
*   `GET /`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { playgrounds: [ { id, title, language, code, input, updatedAt } ] } }`
*   `POST /`
    *   *Auth:* Private
    *   *Request Body:* `{ title, language, code, input }`
    *   *Response (201):* `{ success: true, data: { playground } }`
*   `PUT /:id`
    *   *Auth:* Private
    *   *Request Body:* `{ title, language, code, input }`
    *   *Response (200):* `{ success: true, data: { playground } }`
*   `DELETE /:id`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, message: "Playground deleted successfully" }`
*   `POST /run`
    *   *Auth:* Private
    *   *Request Body:* `{ language, code, input }`
    *   *Response (200):* `{ success: true, data: { stdout, stderr, executionTimeMs } }`

---

### H. Flashcards Module (`/api/flashcards`)
*   `GET /decks`
    *   *Auth:* Public
    *   *Response (200):* `{ success: true, data: { decks: [ { id, name, iconName, cardCount } ] } }`
*   `GET /decks/:deckId`
    *   *Auth:* Public
    *   *Response (200):* `{ success: true, data: { deck: { id, name, cards: [ { id, question, answer, timeComplexity, spaceComplexity, codeSnippets } ] } } }`

---

### I. Account & Preferences Module (`/api/account`)
*   `GET /profile`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { user: { id, name, email, avatarUrl }, settings: { theme, defaultLanguage, fontSize, tabSize, wordWrap, dailyGoal, defaultDifficulty, flashcardLanguage } } }`
*   `PUT /profile`
    *   *Auth:* Private
    *   *Request Body:* `{ name, email }`
    *   *Response (200):* `{ success: true, data: { user: { name, email } } }`
*   `PUT /settings`
    *   *Auth:* Private
    *   *Request Body:* `{ theme, defaultLanguage, fontSize, tabSize, wordWrap, dailyGoal, defaultDifficulty, flashcardLanguage }`
    *   *Response (200):* `{ success: true, data: { settings } }`
*   `GET /backup/export`
    *   *Auth:* Private
    *   *Response (200):* `{ success: true, data: { backupJson } }` (Returns all user-generated data for local storage backup compatibility).
*   `POST /backup/import`
    *   *Auth:* Private
    *   *Request Body:* `{ backupJson }`
    *   *Response (200):* `{ success: true, message: "Backup data imported successfully" }`
*   `POST /reset`
    *   *Auth:* Private
    *   *Request Body:* `{ mode: 'statistics' | 'all' }`
    *   *Response (200):* `{ success: true, message: "Data reset executed successfully" }`

---

## 7. Validation Strategy

Input validation is enforced at the router layer using **Zod** schema validation middleware. This prevents malformed data from reaching the database, helping avoid query errors or resource corruption.

### A. Validation Middleware Workflow
The middleware parses the request body, parameters, and query strings. If validation fails, it catches the validation issues, stops route execution, and passes the validation errors to the global error handler.

```typescript
import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';

export const validate = (schema: AnyZodObject) => 
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      
      // Reassign validated data to discard unvalidated input fields
      req.body = parsed.body;
      req.query = parsed.query;
      req.params = parsed.params;
      
      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(error); // Caught by global error handler
      }
      return next(error);
    }
  };
```

### B. Validation Schema Design
Schemas are grouped by feature, validating required fields, formats, lengths, and constraints.

```typescript
import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  }),
});

export const importProblemSchema = z.object({
  body: z.object({
    url: z.string().url('Invalid LeetCode URL').regex(/leetcode\.com\/problems\/[a-z0-9-]+/, 'Must be a valid LeetCode problem URL'),
    code: z.string().min(5, 'Code snippet is too short'),
    notes: z.string().optional(),
    resolveConflict: z.enum(['new', 'update']).default('update'),
  }),
});
```

---

## 8. Error Architecture

The error handling system is centralized. It captures unexpected errors, prevents stack traces from being exposed to the client in production, and standardizes error responses.

### A. Core Error Framework
The base error class, `AppError`, extends the native JavaScript `Error` class and is subclassed by operational errors.

```text
AppError (base class)
├── BadRequestError (400)
├── ValidationError (400, for Zod errors)
├── UnauthorizedError (401)
├── ForbiddenError (403)
├── NotFoundError (404)
├── ConflictError (409, for duplicate fields or Prisma constraint violations)
└── InternalServerError (500)
```

---

### B. Standard Response JSON Formats

#### 1. Success Response (200/201 Status)
```json
{
  "success": true,
  "data": {
    "id": "two-sum",
    "title": "Two Sum",
    "difficulty": "Easy"
  }
}
```

#### 2. Validation Error (400 Bad Request Status)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input validation failed.",
    "details": [
      {
        "field": "body.email",
        "issue": "Invalid email address"
      }
    ]
  }
}
```

#### 3. Authentication Failures (401 Unauthorized Status)
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Access token is missing or has expired."
  }
}
```

#### 4. Database Conflict (409 Conflict Status)
```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "A resource with this key already exists."
  }
}
```

---

## 9. Security Blueprint

To ensure SaaS production readiness, the backend incorporates the following security controls:

### A. Network & API Protection
*   **CORS (Cross-Origin Resource Sharing):** Whitelists client-side application origins and rejects unauthorized API requests. Credentials sharing (HttpOnly cookies) is explicitly permitted for the whitelisted client domain.
*   **Helmet:** Attaches HTTP security headers to protect against common web vulnerabilities:
    *   Strict-Transport-Security (enforces HTTPS).
    *   X-Frame-Options (prevents clickjacking by disabling frame embedding).
    *   Content-Security-Policy (blocks unauthorized script source injections).
*   **Rate Limiting:** Protects key endpoints to prevent brute-force attacks and abuse:
    *   `/api/auth/login`, `/api/auth/register`: Max 10 requests per 15 minutes per IP.
    *   `/api/problems/:id/intelligence/regenerate`: Max 5 requests per minute per user ID (throttling LLM API costs).
    *   All endpoints: Max 100 requests per minute per IP.

### B. Database & Query Security
*   **Prisma Parameterized Queries:** Prisma ORM compiles JavaScript/TypeScript actions into parameterized SQL statements, helping prevent SQL injection vulnerabilities.
*   **Raw SQL Restrictions:** Raw database queries (`prisma.$queryRaw`) are forbidden unless required for performance or complex indexing. If required, queries must use strict tagged templates.

### C. Cryptography & Hashing
*   **Passwords Hashing:** User passwords are hashed using `bcrypt` (or `bcryptjs`) with a cost factor of **12 rounds**, which balances hashing strength and performance.
*   **Token Security:** JWT and OAuth configuration secrets are cryptographically random values stored in environment variables, and the encryption keys are rotated periodically.

---

## 10. Future Scalability Blueprint

The database and code designs are structured to allow for updates and scaling without requiring core schema refactoring.

### A. Spaced Repetition Scheduler Integration
To support systematic reviews (e.g., using the SuperMemo SM-2 algorithm), we can extend the existing `VaultProgress` table without changing its structure:
1.  **Schema Extension:** Add three columns to `VaultProgress`:
    *   `next_review_date`: `TIMESTAMPTZ` (nullable).
    *   `interval_days`: `INTEGER` (default `0`).
    *   `easiness_factor`: `NUMERIC(4,2)` (default `2.50`).
2.  **Scheduler Logic:** A daily backend cron job queries:
    ```sql
    SELECT * FROM "VaultProgress" WHERE next_review_date <= NOW();
    ```
    This updates the user's dashboard statistics showing which cards are due for review.

### B. AI Sandbox Compilation Scaling
Currently, Monaco editor sandbox runs are transient. If we need to support compiling languages securely at scale:
1.  **Transient sandbox running:** To prevent code execution inside our API runtime, the server submits compilation requests to an isolated container service (such as Judge0 or a serverless AWS Lambda worker).
2.  **Historical tracking schema:** To store execution records without cluttering the `Playgrounds` table, we can introduce a new table:
    *   `PlaygroundSubmissions`: `id` (UUID PK), `playground_id` (FK to Playgrounds), `stdout` (TEXT), `stderr` (TEXT), `runtime_ms` (INTEGER), `status` (Enum for success/error), `created_at` (TIMESTAMPTZ).

### C. Achievements & Streaks Engine
We track user streaks and achievements asynchronously to keep request-response cycles fast:
1.  When a user completes a video or passes a code test, the controller issues a database update.
2.  An asynchronous service listens for events and processes updates:
    ```mermaid
    graph LR
        A[User Actions] -->|Event Trigger| B(Event Queue/Emitter)
        B --> C[Achievement Processor]
        B --> D[Streak Calculator]
        C -->|Match Rules| E[Insert LearningAchievements]
        D -->|Update Streaks| F[Update DashboardStatistics]
    ```
    This keeps user-facing operations responsive while updating analytical data in the background.

### D. Community & Solutions Sharing
To support a collaborative coding vault:
1.  **Public Playgrounds:** Add `is_public` (`BOOLEAN`, default `false`) to the `Playgrounds` table.
2.  **Community Solutions:** Introduce a table:
    *   `CommunitySolutions`: `id` (UUID PK), `user_solution_id` (FK to UserSolutions), `upvotes` (INTEGER), `comments_count` (INTEGER), `created_at` (TIMESTAMPTZ).
    These records are queryable by all users, keeping collaborative content separate from private user progress logs.
