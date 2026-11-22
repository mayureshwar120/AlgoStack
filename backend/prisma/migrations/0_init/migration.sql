-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AuthProvider" AS ENUM ('email', 'github', 'google');

-- CreateEnum
CREATE TYPE "Theme" AS ENUM ('light', 'dark', 'system');

-- CreateEnum
CREATE TYPE "VaultLanguage" AS ENUM ('cpp', 'python', 'c', 'java');

-- CreateEnum
CREATE TYPE "WordWrap" AS ENUM ('on', 'off');

-- CreateEnum
CREATE TYPE "DefaultDifficulty" AS ENUM ('Mixed', 'Easy', 'Medium', 'Hard');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('Easy', 'Medium', 'Hard');

-- CreateEnum
CREATE TYPE "ProblemStatus" AS ENUM ('Draft', 'Not Started', 'In Progress', 'Solved', 'Needs Review');

-- CreateEnum
CREATE TYPE "CodeLanguage" AS ENUM ('Python', 'Java', 'C++', 'JavaScript');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('Imported', 'Processing', 'Generated', 'Failed');

-- CreateEnum
CREATE TYPE "NoteType" AS ENUM ('personal', 'future-me');

-- CreateEnum
CREATE TYPE "VideoStatus" AS ENUM ('Not Started', 'In Progress', 'Completed');

-- CreateEnum
CREATE TYPE "GeneratedBy" AS ENUM ('seed', 'ai');

-- CreateEnum
CREATE TYPE "RememberingAttemptResult" AS ENUM ('Passed', 'Failed', 'Compile Error', 'Runtime Error');

-- CreateEnum
CREATE TYPE "RecommendationEventType" AS ENUM ('IMPRESSION', 'OPEN', 'WATCH_START', 'WATCH_COMPLETE', 'SKIP');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255),
    "avatar_url" VARCHAR(2048),
    "provider" "AuthProvider" NOT NULL DEFAULT 'email',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_settings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "theme" "Theme" NOT NULL DEFAULT 'system',
    "default_language" "VaultLanguage" NOT NULL DEFAULT 'cpp',
    "font_size" INTEGER NOT NULL DEFAULT 14,
    "tab_size" INTEGER NOT NULL DEFAULT 4,
    "word_wrap" "WordWrap" NOT NULL DEFAULT 'on',
    "daily_goal" INTEGER NOT NULL DEFAULT 3,
    "default_difficulty" "DefaultDifficulty" NOT NULL DEFAULT 'Mixed',
    "flashcard_language" "VaultLanguage" NOT NULL DEFAULT 'cpp',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problems" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "slug" VARCHAR(255) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "difficulty" "Difficulty" NOT NULL,
    "acceptance_rate" DECIMAL(5,2) NOT NULL,
    "description" TEXT NOT NULL,
    "constraints" TEXT[],
    "source_url" VARCHAR(2048) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "problems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problem_tags" (
    "problem_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,

    CONSTRAINT "problem_tags_pkey" PRIMARY KEY ("problem_id","tag_id")
);

-- CreateTable
CREATE TABLE "problem_relations" (
    "source_problem_id" UUID NOT NULL,
    "target_problem_id" UUID NOT NULL,

    CONSTRAINT "problem_relations_pkey" PRIMARY KEY ("source_problem_id","target_problem_id")
);

-- CreateTable
CREATE TABLE "problem_imports" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "url" VARCHAR(2048) NOT NULL,
    "slug" VARCHAR(255) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "language" VARCHAR(50) NOT NULL,
    "code" TEXT NOT NULL,
    "notes" TEXT,
    "tags" VARCHAR(100)[],
    "difficulty" VARCHAR(50) NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'Imported',
    "version" INTEGER NOT NULL DEFAULT 1,
    "imported_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_edited" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "problem_imports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_solutions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "source_code" TEXT NOT NULL,
    "language" "CodeLanguage" NOT NULL,
    "submission_date" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "imported_from_leetcode" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_solutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "problem_intelligence" (
    "id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "generated_by" "GeneratedBy" NOT NULL DEFAULT 'seed',
    "generated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cache_key" VARCHAR(255) NOT NULL,
    "stale" BOOLEAN NOT NULL DEFAULT false,
    "core_idea_pattern" VARCHAR(255) NOT NULL,
    "core_idea_intuition" TEXT NOT NULL,
    "core_idea_key_insight" TEXT NOT NULL,
    "solution_hub" JSONB NOT NULL,
    "common_mistakes" TEXT[],
    "interview_tips" TEXT[],
    "youtube_videos" JSONB NOT NULL DEFAULT '[]',
    "similar_questions" JSONB NOT NULL DEFAULT '[]',

    CONSTRAINT "problem_intelligence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "type" "NoteType" NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vault_progress" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "status" "ProblemStatus" NOT NULL DEFAULT 'Not Started',
    "language" "VaultLanguage" NOT NULL DEFAULT 'cpp',
    "problem_review" BOOLEAN NOT NULL DEFAULT false,
    "logic_review" BOOLEAN NOT NULL DEFAULT false,
    "remembering_test" BOOLEAN NOT NULL DEFAULT false,
    "notes_added" BOOLEAN NOT NULL DEFAULT false,
    "test_draft_code" TEXT,
    "test_duration_seconds" INTEGER,
    "test_completed_at" TIMESTAMPTZ,
    "open_count" INTEGER NOT NULL DEFAULT 0,
    "last_opened_at" TIMESTAMPTZ,
    "review_count" INTEGER NOT NULL DEFAULT 0,
    "active_revision_count" INTEGER NOT NULL DEFAULT 0,
    "last_active_revision_at" TIMESTAMPTZ,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "vault_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "remembering_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "language" "VaultLanguage" NOT NULL,
    "duration_seconds" INTEGER NOT NULL,
    "result" "RememberingAttemptResult" NOT NULL DEFAULT 'Failed',
    "output" TEXT,
    "expected_output" TEXT,
    "error_message" TEXT,
    "completed_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "remembering_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcard_decks" (
    "id" VARCHAR(255) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "icon_name" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flashcard_decks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcards" (
    "id" VARCHAR(255) NOT NULL,
    "deck_id" VARCHAR(255) NOT NULL,
    "problem_id" UUID,
    "user_id" UUID,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "category" VARCHAR(100) NOT NULL DEFAULT 'LOGIC',
    "difficulty" VARCHAR(50) NOT NULL DEFAULT 'MODERATE',
    "time_complexity" VARCHAR(50) NOT NULL DEFAULT 'O(N)',
    "space_complexity" VARCHAR(50) NOT NULL DEFAULT 'O(1)',
    "code_snippets" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flashcards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcard_reviews" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "card_id" VARCHAR(255) NOT NULL,
    "problem_id" UUID NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "response_time_ms" INTEGER,
    "reviewed_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flashcard_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_tracks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "playlist_url" VARCHAR(2048) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "thumbnail_url" VARCHAR(2048) NOT NULL,
    "total_videos" INTEGER NOT NULL,
    "imported_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_video_id" VARCHAR(255),
    "notes" TEXT,

    CONSTRAINT "learning_tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "track_videos" (
    "id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "youtube_video_id" VARCHAR(255) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "url" VARCHAR(2048) NOT NULL,
    "status" "VideoStatus" NOT NULL DEFAULT 'Not Started',
    "duration" VARCHAR(50),
    "playlist_context_url" VARCHAR(2048) NOT NULL,
    "sequence" INTEGER NOT NULL,

    CONSTRAINT "track_videos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playgrounds" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "language" "VaultLanguage" NOT NULL DEFAULT 'cpp',
    "code" TEXT NOT NULL DEFAULT '',
    "input" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "playgrounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dashboard_statistics" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "current_streak" INTEGER NOT NULL DEFAULT 0,
    "best_streak" INTEGER NOT NULL DEFAULT 0,
    "weekly_progress" BOOLEAN[],
    "mastery_percentage" INTEGER NOT NULL DEFAULT 0,
    "total_study_seconds" BIGINT NOT NULL DEFAULT 0,
    "last_activity_date" DATE,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "dashboard_statistics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_achievements" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "achievement_key" VARCHAR(100) NOT NULL,
    "unlocked_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "learning_achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revision_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "started_at" TIMESTAMPTZ NOT NULL,
    "ended_at" TIMESTAMPTZ,
    "duration_seconds" INTEGER,
    "score" INTEGER,
    "problems_reviewed" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "revision_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recommendation_events" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "video_id" VARCHAR(255) NOT NULL,
    "event_type" "RecommendationEventType" NOT NULL,
    "score_at_recommendation" INTEGER,
    "position_at_recommendation" INTEGER,
    "query" VARCHAR(500),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recommendation_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "practice_problems" (
    "id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "user_id" UUID,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT NOT NULL,
    "input_format" TEXT NOT NULL,
    "output_format" TEXT NOT NULL,
    "constraints" TEXT[],
    "example_input" TEXT NOT NULL,
    "example_output" TEXT NOT NULL,
    "example_explanation" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL DEFAULT 'Easy',
    "concept" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "starter_code" TEXT NOT NULL DEFAULT '',
    "solution_code" TEXT NOT NULL DEFAULT '',
    "visible_test_cases" JSONB NOT NULL,
    "hidden_test_cases" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "practice_problems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "remembering_quizzes" (
    "id" UUID NOT NULL,
    "problem_id" UUID NOT NULL,
    "difficulty" VARCHAR(100) NOT NULL,
    "questions" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "remembering_quizzes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_study_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "currently_studying" VARCHAR(100) NOT NULL DEFAULT 'Arrays',
    "confidence_level" VARCHAR(50) NOT NULL DEFAULT 'confident',
    "focus_today" VARCHAR(50) NOT NULL DEFAULT 'decide',
    "daily_time_budget_minutes" INTEGER NOT NULL DEFAULT 30,
    "topics_studied" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "struggle_areas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "excluded_topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "goal_notes" TEXT,
    "last_check_in_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_study_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_activities" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "problem_id" UUID,
    "activity_type" VARCHAR(100) NOT NULL,
    "activity_level" INTEGER NOT NULL DEFAULT 1,
    "metadata" JSONB DEFAULT '{}',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "learning_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_plan_caches" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "plan_data" JSONB NOT NULL,
    "generated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "study_plan_caches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_users_email" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "user_settings_user_id_key" ON "user_settings"("user_id");

-- CreateIndex
CREATE INDEX "idx_usersettings_user_id" ON "user_settings"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "problems_slug_key" ON "problems"("slug");

-- CreateIndex
CREATE INDEX "idx_problems_slug" ON "problems"("slug");

-- CreateIndex
CREATE INDEX "idx_problems_user_id" ON "problems"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "tags_name_key" ON "tags"("name");

-- CreateIndex
CREATE INDEX "idx_tags_name" ON "tags"("name");

-- CreateIndex
CREATE INDEX "idx_problem_tags_problem_id" ON "problem_tags"("problem_id");

-- CreateIndex
CREATE INDEX "idx_problem_tags_tag_id" ON "problem_tags"("tag_id");

-- CreateIndex
CREATE INDEX "idx_relations_source_id" ON "problem_relations"("source_problem_id");

-- CreateIndex
CREATE INDEX "idx_relations_target_id" ON "problem_relations"("target_problem_id");

-- CreateIndex
CREATE INDEX "idx_imports_user_id" ON "problem_imports"("user_id");

-- CreateIndex
CREATE INDEX "idx_imports_slug" ON "problem_imports"("slug");

-- CreateIndex
CREATE INDEX "idx_solutions_user_problem" ON "user_solutions"("user_id", "problem_id");

-- CreateIndex
CREATE UNIQUE INDEX "problem_intelligence_problem_id_key" ON "problem_intelligence"("problem_id");

-- CreateIndex
CREATE INDEX "idx_intel_problem_id" ON "problem_intelligence"("problem_id");

-- CreateIndex
CREATE INDEX "idx_notes_user_problem" ON "notes"("user_id", "problem_id");

-- CreateIndex
CREATE UNIQUE INDEX "notes_user_id_problem_id_type_key" ON "notes"("user_id", "problem_id", "type");

-- CreateIndex
CREATE INDEX "idx_progress_user_id" ON "vault_progress"("user_id");

-- CreateIndex
CREATE INDEX "idx_progress_user_problem" ON "vault_progress"("user_id", "problem_id");

-- CreateIndex
CREATE UNIQUE INDEX "vault_progress_user_id_problem_id_key" ON "vault_progress"("user_id", "problem_id");

-- CreateIndex
CREATE INDEX "idx_attempts_user_problem" ON "remembering_attempts"("user_id", "problem_id");

-- CreateIndex
CREATE INDEX "idx_flashcards_deck_id" ON "flashcards"("deck_id");

-- CreateIndex
CREATE INDEX "idx_flashcards_problem_id" ON "flashcards"("problem_id");

-- CreateIndex
CREATE INDEX "idx_flashcards_user_id" ON "flashcards"("user_id");

-- CreateIndex
CREATE INDEX "idx_flashcards_user_problem" ON "flashcards"("user_id", "problem_id");

-- CreateIndex
CREATE INDEX "idx_flashcard_reviews_user_id" ON "flashcard_reviews"("user_id");

-- CreateIndex
CREATE INDEX "idx_flashcard_reviews_card_id" ON "flashcard_reviews"("card_id");

-- CreateIndex
CREATE INDEX "idx_flashcard_reviews_problem_id" ON "flashcard_reviews"("problem_id");

-- CreateIndex
CREATE INDEX "idx_flashcard_reviews_user_problem" ON "flashcard_reviews"("user_id", "problem_id");

-- CreateIndex
CREATE INDEX "idx_tracks_user_id" ON "learning_tracks"("user_id");

-- CreateIndex
CREATE INDEX "idx_trackvideos_track_id" ON "track_videos"("track_id");

-- CreateIndex
CREATE UNIQUE INDEX "track_videos_track_id_youtube_video_id_key" ON "track_videos"("track_id", "youtube_video_id");

-- CreateIndex
CREATE INDEX "idx_playgrounds_user_id" ON "playgrounds"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "dashboard_statistics_user_id_key" ON "dashboard_statistics"("user_id");

-- CreateIndex
CREATE INDEX "idx_stats_user_id" ON "dashboard_statistics"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "idx_refreshtokens_hash" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "idx_refreshtokens_user" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "idx_achievements_user" ON "learning_achievements"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_achievements_user_id_achievement_key_key" ON "learning_achievements"("user_id", "achievement_key");

-- CreateIndex
CREATE INDEX "idx_revision_sessions_user_id" ON "revision_sessions"("user_id");

-- CreateIndex
CREATE INDEX "idx_rec_events_user_id" ON "recommendation_events"("user_id");

-- CreateIndex
CREATE INDEX "idx_rec_events_problem_id" ON "recommendation_events"("problem_id");

-- CreateIndex
CREATE INDEX "practice_problems_problem_id_idx" ON "practice_problems"("problem_id");

-- CreateIndex
CREATE INDEX "practice_problems_user_id_idx" ON "practice_problems"("user_id");

-- CreateIndex
CREATE INDEX "practice_problems_problem_id_user_id_idx" ON "practice_problems"("problem_id", "user_id");

-- CreateIndex
CREATE INDEX "idx_rem_quizzes_problem_id" ON "remembering_quizzes"("problem_id");

-- CreateIndex
CREATE UNIQUE INDEX "remembering_quizzes_problem_id_difficulty_key" ON "remembering_quizzes"("problem_id", "difficulty");

-- CreateIndex
CREATE UNIQUE INDEX "user_study_preferences_user_id_key" ON "user_study_preferences"("user_id");

-- CreateIndex
CREATE INDEX "idx_study_prefs_user_id" ON "user_study_preferences"("user_id");

-- CreateIndex
CREATE INDEX "idx_learning_act_user_id" ON "learning_activities"("user_id");

-- CreateIndex
CREATE INDEX "idx_learning_act_problem_id" ON "learning_activities"("problem_id");

-- CreateIndex
CREATE INDEX "idx_learning_act_user_type" ON "learning_activities"("user_id", "activity_type");

-- CreateIndex
CREATE INDEX "idx_learning_act_user_level" ON "learning_activities"("user_id", "activity_level");

-- CreateIndex
CREATE UNIQUE INDEX "study_plan_caches_user_id_key" ON "study_plan_caches"("user_id");

-- CreateIndex
CREATE INDEX "idx_study_plan_user_id" ON "study_plan_caches"("user_id");

-- AddForeignKey
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problems" ADD CONSTRAINT "problems_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_tags" ADD CONSTRAINT "problem_tags_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_tags" ADD CONSTRAINT "problem_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_relations" ADD CONSTRAINT "problem_relations_source_problem_id_fkey" FOREIGN KEY ("source_problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_relations" ADD CONSTRAINT "problem_relations_target_problem_id_fkey" FOREIGN KEY ("target_problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_imports" ADD CONSTRAINT "problem_imports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_solutions" ADD CONSTRAINT "user_solutions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_solutions" ADD CONSTRAINT "user_solutions_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "problem_intelligence" ADD CONSTRAINT "problem_intelligence_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notes" ADD CONSTRAINT "notes_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vault_progress" ADD CONSTRAINT "vault_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vault_progress" ADD CONSTRAINT "vault_progress_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "remembering_attempts" ADD CONSTRAINT "remembering_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "remembering_attempts" ADD CONSTRAINT "remembering_attempts_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_deck_id_fkey" FOREIGN KEY ("deck_id") REFERENCES "flashcard_decks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_reviews" ADD CONSTRAINT "flashcard_reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_reviews" ADD CONSTRAINT "flashcard_reviews_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "flashcards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_reviews" ADD CONSTRAINT "flashcard_reviews_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_tracks" ADD CONSTRAINT "learning_tracks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "track_videos" ADD CONSTRAINT "track_videos_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "learning_tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playgrounds" ADD CONSTRAINT "playgrounds_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dashboard_statistics" ADD CONSTRAINT "dashboard_statistics_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_achievements" ADD CONSTRAINT "learning_achievements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revision_sessions" ADD CONSTRAINT "revision_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendation_events" ADD CONSTRAINT "recommendation_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendation_events" ADD CONSTRAINT "recommendation_events_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_problems" ADD CONSTRAINT "practice_problems_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "practice_problems" ADD CONSTRAINT "practice_problems_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "remembering_quizzes" ADD CONSTRAINT "remembering_quizzes_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_study_preferences" ADD CONSTRAINT "user_study_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_activities" ADD CONSTRAINT "learning_activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_activities" ADD CONSTRAINT "learning_activities_problem_id_fkey" FOREIGN KEY ("problem_id") REFERENCES "problems"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study_plan_caches" ADD CONSTRAINT "study_plan_caches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

