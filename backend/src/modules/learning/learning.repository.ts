import { prisma } from '../../utils/prisma.js';
import { logger } from '../../utils/logger.js';
import type {
  TopicKnowledgeState,
  PatternExposureItem,
  MistakeMemoryItem,
  LearningBalance,
  DsaProfileStats,
  ConfidenceComparison,
  StructuredLearningProfile,
  StudyPreferencesPayload,
  LogActivityPayload,
  RevisionDueProblem,
  UserAchievementItem,
  AchievementCertificate,
  DashboardOverviewResponse,
} from './learning.types.js';
import {
  calculateStreak,
  formatDateInTimezone,
  getTodayDateStr,
  getPreviousDateStr,
} from './streak.utils.js';

const STANDARD_PATTERNS = [
  'Two Pointers',
  'Hash Table & Map',
  'Sliding Window',
  'Binary Search',
  'DFS & BFS',
  'Dynamic Programming',
  'Stack & Monotonic Stack',
  'Greedy',
  'Prefix Sum',
  'Backtracking',
  'Divide and Conquer',
];

export const learningRepository = {
  /**
   * Retrieves or creates default user study preferences.
   */
  async getStudyPreferences(userId: string) {
    let prefs = await prisma.userStudyPreference.findUnique({
      where: { userId },
    });

    if (!prefs) {
      prefs = await prisma.userStudyPreference.create({
        data: {
          userId,
          currentlyStudying: 'Arrays',
          confidenceLevel: 'confident',
          focusToday: 'decide',
          dailyTimeBudgetMinutes: 30,
          topicsStudied: ['Arrays'],
          struggleAreas: [],
          excludedTopics: [],
        },
      });
    }

    return prefs;
  },

  /**
   * Updates user study preferences.
   */
  async updateStudyPreferences(userId: string, data: StudyPreferencesPayload) {
    return prisma.userStudyPreference.upsert({
      where: { userId },
      update: {
        ...(data.currentlyStudying && { currentlyStudying: data.currentlyStudying }),
        ...(data.confidenceLevel && { confidenceLevel: data.confidenceLevel }),
        ...(data.focusToday && { focusToday: data.focusToday }),
        ...(data.dailyTimeBudgetMinutes !== undefined && { dailyTimeBudgetMinutes: data.dailyTimeBudgetMinutes }),
        ...(data.topicsStudied && { topicsStudied: data.topicsStudied }),
        ...(data.struggleAreas && { struggleAreas: data.struggleAreas }),
        ...(data.excludedTopics && { excludedTopics: data.excludedTopics }),
        ...(data.goalNotes !== undefined && { goalNotes: data.goalNotes }),
        lastCheckInAt: new Date(),
      },
      create: {
        userId,
        currentlyStudying: data.currentlyStudying || 'Arrays',
        confidenceLevel: data.confidenceLevel || 'confident',
        focusToday: data.focusToday || 'decide',
        dailyTimeBudgetMinutes: data.dailyTimeBudgetMinutes || 30,
        topicsStudied: data.topicsStudied || ['Arrays'],
        struggleAreas: data.struggleAreas || [],
        excludedTopics: data.excludedTopics || [],
        goalNotes: data.goalNotes || null,
        lastCheckInAt: new Date(),
      },
    });
  },

  /**
   * Logs a learning activity and updates corresponding VaultProgress counters.
   */
  async logActivity(userId: string, payload: LogActivityPayload) {
    const activityLevel =
      payload.activityLevel ||
      (payload.activityType.includes('TEST_COMPLETED') ||
      payload.activityType.includes('CHALLENGE_COMPLETED') ||
      payload.activityType.includes('FLASHCARD')
        ? 3
        : payload.activityType.includes('REVIEW') ||
          payload.activityType.includes('VIEWED')
        ? 2
        : 1);

    const activity = await prisma.learningActivity.create({
      data: {
        userId,
        problemId: payload.problemId || null,
        activityType: payload.activityType,
        activityLevel,
        metadata: payload.metadata || {},
      },
    });

    // If a problemId is attached, update VaultProgress accordingly
    if (payload.problemId) {
      try {
        const updateData: any = {};
        const now = new Date();

        if (activityLevel === 1) {
          updateData.openCount = { increment: 1 };
          updateData.lastOpenedAt = now;
        } else if (activityLevel === 2) {
          updateData.reviewCount = { increment: 1 };
          if (payload.activityType === 'PROBLEM_REVIEWED') updateData.problemReview = true;
          if (payload.activityType === 'AI_LOGIC_VIEWED') updateData.logicReview = true;
        } else if (activityLevel === 3) {
          updateData.activeRevisionCount = { increment: 1 };
          updateData.lastActiveRevisionAt = now;
        }

        await prisma.vaultProgress.upsert({
          where: {
            uq_progress_user_problem: {
              userId,
              problemId: payload.problemId,
            },
          },
          update: updateData,
          create: {
            userId,
            problemId: payload.problemId,
            openCount: activityLevel === 1 ? 1 : 0,
            lastOpenedAt: activityLevel === 1 ? now : null,
            reviewCount: activityLevel === 2 ? 1 : 0,
            activeRevisionCount: activityLevel === 3 ? 1 : 0,
            lastActiveRevisionAt: activityLevel === 3 ? now : null,
            problemReview: payload.activityType === 'PROBLEM_REVIEWED',
            logicReview: payload.activityType === 'AI_LOGIC_VIEWED',
          },
        });
      } catch (err: any) {
        logger.warn({ error: err?.message }, 'Failed to sync VaultProgress on logActivity');
      }
    }

    return activity;
  },

  /**
   * Retrieves user's active cached study plan if valid.
   */
  async getStudyPlanCache(userId: string) {
    return prisma.studyPlanCache.findUnique({
      where: { userId },
    });
  },

  /**
   * Saves study plan in cache.
   */
  async setStudyPlanCache(userId: string, planData: any) {
    return prisma.studyPlanCache.upsert({
      where: { userId },
      update: {
        planData,
        generatedAt: new Date(),
      },
      create: {
        userId,
        planData,
        generatedAt: new Date(),
      },
    });
  },

  /**
   * Clears the study plan cache for a user.
   */
  async clearStudyPlanCache(userId: string) {
    try {
      await prisma.studyPlanCache.delete({
        where: { userId },
      });
    } catch {
      // Ignored if not found
    }
  },

  /**
   * Deterministically calculates the full structured learning profile.
   */
  async getStructuredLearningProfile(userId: string, timeZone?: string): Promise<StructuredLearningProfile> {
    const preferences = await this.getStudyPreferences(userId);

    // 1. Fetch all user problems with tags, intelligence, and progress
    const problems = await prisma.problem.findMany({
      where: {
        OR: [
          { userId },
          { solutions: { some: { userId } } },
          { progress: { some: { userId } } },
          { flashcards: { some: { userId } } },
          { attempts: { some: { userId } } },
          { practiceProblems: { some: { userId } } },
        ],
      },
      include: {
        tags: {
          include: { tag: true },
        },
        intelligence: true,
        progress: {
          where: { userId },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 2. Fetch remembering attempts
    const attempts = await prisma.rememberingAttempt.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
    });

    // 3. Fetch practice problems (Similar Logic Challenges)
    const practiceProblems = await prisma.practiceProblem.findMany({
      where: { userId },
    });

    // 4. Fetch learning activities
    const activities = await prisma.learningActivity.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    // 5. Fetch user flashcard reviews
    const userFlashcardReviews = await prisma.flashcardReview.findMany({
      where: { userId },
      select: { problemId: true, isCorrect: true, reviewedAt: true },
      orderBy: { reviewedAt: 'desc' },
    });

    const now = Date.now();

    // Map problems with evidence-based scoring and improvement tracking
    const problemStats = problems.map((p) => {
      const prog = p.progress[0];
      const pAttempts = attempts.filter((a) => a.problemId === p.id);

      const parsedScores: Array<{ score: number; completedAt: Date; passed: boolean }> = [];
      for (const att of pAttempts) {
        let score: number | null = null;
        const match =
          att.output?.match(/Score:\s*(\d+)/i) ||
          att.code?.match(/Active Recall (?:Quiz|Assessment)(?:\s*\([^)]*\))?:\s*(\d+)%/i) ||
          att.code?.match(/Quiz:\s*(\d+)%/i);
        if (match) {
          score = parseInt(match[1], 10);
        } else {
          score = att.result === 'Passed' ? 100 : 40;
        }
        if (score !== null && !isNaN(score)) {
          parsedScores.push({
            score,
            completedAt: att.completedAt,
            passed: att.result === 'Passed' || score > 75,
          });
        }
      }

      const testCount = parsedScores.length;
      const latestTestScore = testCount > 0 ? parsedScores[0].score : null;
      const previousTestScore = testCount > 1 ? parsedScores[1].score : null;
      const isImproving =
        latestTestScore !== null &&
        previousTestScore !== null &&
        latestTestScore > previousTestScore;

      // Effective score: recency-focused, never allowing an old low score to permanently drag down newer demonstrated improvement
      let effectiveScore: number | null = null;
      if (testCount === 1) {
        effectiveScore = latestTestScore;
      } else if (testCount > 1 && latestTestScore !== null) {
        if (isImproving && latestTestScore >= 75) {
          effectiveScore = latestTestScore;
        } else {
          const allScoresSum = parsedScores.reduce((acc, curr) => acc + curr.score, 0);
          const histAvg = allScoresSum / testCount;
          effectiveScore = Math.round(latestTestScore * 0.75 + histAvg * 0.25);
        }
      }

      // Challenges for this problem
      const pChallenges = activities.filter(
        (a) => a.problemId === p.id && a.activityType === 'CHALLENGE_COMPLETED'
      );
      const challengeCount = pChallenges.length;
      const challengePassCount = pChallenges.filter((c) => (c.metadata as any)?.passed === true).length;
      const avgChallengeScore =
        challengeCount > 0 ? Math.round((challengePassCount / challengeCount) * 100) : null;

      // Flashcards for this problem
      const pFlashcards = userFlashcardReviews.filter((fr) => fr.problemId === p.id);
      const flashcardCount = pFlashcards.length;
      const flashcardCorrectCount = pFlashcards.filter((fr) => fr.isCorrect).length;
      const flashcardRecallRate =
        flashcardCount > 0 ? Math.round((flashcardCorrectCount / flashcardCount) * 100) : null;

      // Calculate last active revision time from all authentic signals
      const revisionDates: number[] = [];
      if (prog?.lastActiveRevisionAt) revisionDates.push(new Date(prog.lastActiveRevisionAt).getTime());
      if (prog?.testCompletedAt) revisionDates.push(new Date(prog.testCompletedAt).getTime());
      if (parsedScores[0]) revisionDates.push(new Date(parsedScores[0].completedAt).getTime());
      for (const ch of pChallenges) revisionDates.push(new Date(ch.createdAt).getTime());
      for (const fc of pFlashcards) revisionDates.push(new Date(fc.reviewedAt).getTime());

      const mostRecentRevMs = revisionDates.length > 0 ? Math.max(...revisionDates) : null;
      const daysSinceRevision =
        mostRecentRevMs !== null
          ? Math.max(0, Math.floor((now - mostRecentRevMs) / (1000 * 60 * 60 * 24)))
          : null;

      // Determine problem status category
      let statusCategory: import('./learning.types.js').KnowledgeStatusCategory = 'Insufficient evidence';
      let evidenceSummary = 'No active recall quizzes or challenges completed yet.';

      if (effectiveScore !== null) {
        if (isImproving && effectiveScore >= 75) {
          statusCategory = 'Improving';
          evidenceSummary = `Improved to ${effectiveScore}% (up from ${previousTestScore}% previously).`;
        } else if (effectiveScore >= 75) {
          if (daysSinceRevision !== null && daysSinceRevision > 10) {
            statusCategory = 'Needs revision';
            evidenceSummary = `Strong recall demonstrated (${effectiveScore}%), but ${daysSinceRevision} days since last revision.`;
          } else {
            statusCategory = 'Demonstrated strength';
            evidenceSummary = `Strong recall score of ${effectiveScore}% on active recall assessment.`;
          }
        } else if (effectiveScore < 60) {
          statusCategory = 'Possible knowledge gap';
          evidenceSummary = `Recent quiz score was ${effectiveScore}%, indicating key logic gaps.`;
        } else {
          statusCategory = 'Needs practice';
          evidenceSummary = `Score is ${effectiveScore}%. Additional practice will solidify retention.`;
        }
      } else if (challengeCount > 0) {
        if (challengePassCount > 0) {
          statusCategory = 'Demonstrated strength';
          evidenceSummary = 'Passed Similar Logic Challenge verifying invariant transfer.';
        } else {
          statusCategory = 'Possible knowledge gap';
          evidenceSummary = 'Attempted Similar Logic Challenge with test case failures.';
        }
      } else if (flashcardCount >= 3) {
        if (flashcardRecallRate !== null && flashcardRecallRate >= 75) {
          statusCategory = 'Demonstrated strength';
          evidenceSummary = `Flashcard recall accuracy is ${flashcardRecallRate}%.`;
        } else if (flashcardRecallRate !== null && flashcardRecallRate < 50) {
          statusCategory = 'Possible knowledge gap';
          evidenceSummary = `Flashcard recall accuracy is ${flashcardRecallRate}%.`;
        }
      }

      const tags = p.tags.map((t) => t.tag.name);

      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        difficulty: String(p.difficulty),
        tags,
        openCount: prog?.openCount || 0,
        reviewCount: prog?.reviewCount || 0,
        activeRevisionCount: prog?.activeRevisionCount || (prog?.rememberingTest ? 1 : 0),
        lastActiveRevisionAt: mostRecentRevMs ? new Date(mostRecentRevMs).toISOString() : null,
        daysSinceRevision,
        avgTestScore: effectiveScore,
        latestTestScore,
        previousTestScore,
        effectiveScore,
        isImproving,
        statusCategory,
        evidenceSummary,
        challengeCount,
        challengePassCount,
        avgChallengeScore,
        flashcardCount,
        flashcardRecallRate,
        isSolved:
          prog?.status === 'Solved' ||
          !!prog?.rememberingTest ||
          (effectiveScore !== null && effectiveScore > 75),
        intelligence: p.intelligence,
      };
    });

    // --- A. TOPIC KNOWLEDGE STATES & REVISION RISK ---
    const CORE_DSA_TOPICS = [
      'Arrays',
      'Strings',
      'Hash Maps',
      'Linked Lists',
      'Trees',
      'Graphs',
      'Dynamic Programming',
      'Greedy',
      'Backtracking',
    ];

    const TOPIC_SYNONYMS: Record<string, string[]> = {
      'Arrays': ['array', 'arrays'],
      'Strings': ['string', 'strings'],
      'Hash Maps': ['hash table', 'hash map', 'hashmap', 'hash', 'hash tables', 'hash maps'],
      'Linked Lists': ['linked list', 'linked lists', 'singly linked list', 'doubly-linked list'],
      'Trees': ['tree', 'trees', 'binary tree', 'binary search tree', 'bst', 'trie', 'segment tree'],
      'Graphs': [
        'graph',
        'graphs',
        'breadth-first search',
        'bfs',
        'depth-first search',
        'dfs',
        'topological sort',
        'shortest path',
      ],
      'Dynamic Programming': ['dynamic programming', 'dp'],
      'Greedy': ['greedy'],
      'Backtracking': ['backtracking'],
      'Two Pointers': ['two pointers', 'two-pointers'],
      'Sliding Window': ['sliding window'],
      'Binary Search': ['binary search'],
      'Stack': ['stack', 'monotonic stack'],
      'Queue': ['queue', 'monotonic queue'],
      'Heap': ['heap (priority queue)', 'heap', 'priority queue'],
    };

    const problemMatchesTopic = (p: (typeof problemStats)[0], topic: string) => {
      const topLower = topic.toLowerCase().trim();
      const synonyms = TOPIC_SYNONYMS[topic] || [topLower];

      const problemTagsLower = p.tags.map((t) => t.toLowerCase().trim());
      const patternLower = p.intelligence?.coreIdeaPattern?.toLowerCase() || '';

      for (const syn of synonyms) {
        if (
          problemTagsLower.some(
            (t) => t === syn || (syn.length >= 4 && (t.includes(syn) || syn.includes(t)))
          )
        ) {
          return true;
        }
        if (patternLower && patternLower.includes(syn)) {
          return true;
        }
      }

      return false;
    };

    const distinctTopics = Array.from(
      new Set([
        ...CORE_DSA_TOPICS,
        'Stack',
        'Queue',
        'Binary Search',
        'Two Pointers',
        'Sliding Window',
        ...problems.flatMap((p) => p.tags.map((t) => t.tag.name)),
      ])
    ).filter(Boolean);

    const topicStates: TopicKnowledgeState[] = distinctTopics.map((topic) => {
      const topicProblems = problemStats.filter((p) => problemMatchesTopic(p, topic));
      const problemCount = topicProblems.length;
      const solvedCount = topicProblems.filter((p) => p.isSolved).length;

      let reviewedCount = 0;
      let activeRevisionCount = 0;
      let mostRecentRevisionTime: number | null = null;
      const validScores: number[] = [];
      const latestScores: number[] = [];
      let totalChallenges = 0;
      let passedChallenges = 0;
      let totalFlashcards = 0;
      let correctFlashcards = 0;

      for (const p of topicProblems) {
        reviewedCount += p.reviewCount;
        activeRevisionCount += p.activeRevisionCount;
        if (p.lastActiveRevisionAt) {
          const t = new Date(p.lastActiveRevisionAt).getTime();
          if (mostRecentRevisionTime === null || t > mostRecentRevisionTime) {
            mostRecentRevisionTime = t;
          }
        }
        if (p.effectiveScore !== null) {
          validScores.push(p.effectiveScore);
        }
        if (p.latestTestScore !== null) {
          latestScores.push(p.latestTestScore);
        }
        totalChallenges += p.challengeCount;
        passedChallenges += p.challengePassCount;
        totalFlashcards += p.flashcardCount;
        correctFlashcards += (p.flashcardCount * (p.flashcardRecallRate || 0)) / 100;
      }

      const lastRevisionDaysAgo =
        mostRecentRevisionTime !== null
          ? Math.max(0, Math.floor((now - mostRecentRevisionTime) / (1000 * 60 * 60 * 24)))
          : null;

      const testedProblemCount = validScores.length;
      const avgTestScore =
        testedProblemCount > 0
          ? Math.round(validScores.reduce((a, b) => a + b, 0) / testedProblemCount)
          : null;

      const latestTestScore =
        latestScores.length > 0
          ? Math.round(latestScores.reduce((a, b) => a + b, 0) / latestScores.length)
          : null;

      const avgChallengeScore =
        totalChallenges > 0 ? Math.round((passedChallenges / totalChallenges) * 100) : null;

      const flashcardRecallRate =
        totalFlashcards > 0 ? Math.round((correctFlashcards / totalFlashcards) * 100) : null;

      const anyProblemImproving = topicProblems.some((p) => p.isImproving);
      const isLimitedEvidence = problemCount <= 1;

      // Deterministic State Classification
      let state: TopicKnowledgeState['state'] = 'Not Enough Data';
      let statusCategory: import('./learning.types.js').KnowledgeStatusCategory = 'Insufficient evidence';
      let riskLevel: TopicKnowledgeState['riskLevel'] = 'Low';
      let evidenceSummary = 'No problems imported yet.';

      if (
        problemCount === 0 ||
        (testedProblemCount === 0 && totalChallenges === 0 && totalFlashcards === 0)
      ) {
        state = 'Not Enough Data';
        statusCategory = 'Insufficient evidence';
        riskLevel = 'Low';
        evidenceSummary =
          problemCount === 0
            ? 'No problems in Vault under this topic.'
            : `${problemCount} problem(s) in Vault, but no active recall quizzes completed yet.`;
      } else if (anyProblemImproving && avgTestScore !== null && avgTestScore >= 75) {
        state = 'Improving';
        statusCategory = 'Improving';
        riskLevel = 'Low';
        evidenceSummary =
          'Performance is improving. Recent test scores show higher accuracy than earlier attempts.';
      } else if (avgTestScore !== null && avgTestScore >= 75) {
        if (lastRevisionDaysAgo !== null && lastRevisionDaysAgo > 10) {
          state = 'Refresh Soon';
          statusCategory = 'Needs revision';
          riskLevel = lastRevisionDaysAgo > 21 ? 'High' : 'Medium';
          evidenceSummary = `Demonstrated strong recall (${avgTestScore}%), but last revised ${lastRevisionDaysAgo} days ago. Revision recommended to maintain retention.`;
        } else {
          state = 'Stable';
          statusCategory = 'Demonstrated strength';
          riskLevel = 'Low';
          evidenceSummary = `Consistent high recall accuracy (${avgTestScore}%) with steady study cadence.`;
        }
      } else if (avgTestScore !== null && avgTestScore < 60) {
        if (anyProblemImproving && latestTestScore !== null && latestTestScore >= 75) {
          state = 'Improving';
          statusCategory = 'Improving';
          riskLevel = 'Low';
          evidenceSummary = `Performance is improving. Recent test score reached ${latestTestScore}%.`;
        } else {
          state = 'Recall Weak';
          statusCategory = 'Possible knowledge gap';
          riskLevel = 'High';
          evidenceSummary = `Recent quiz performance indicates recall difficulty (${avgTestScore}%). Focus on core invariants and edge cases.`;
        }
      } else if (avgTestScore !== null && avgTestScore >= 60 && avgTestScore < 75) {
        state = 'Needs Practice';
        statusCategory = 'Needs practice';
        riskLevel = 'Medium';
        evidenceSummary = `Moderate recall score (${avgTestScore}%). Additional challenge practice recommended.`;
      } else if (totalChallenges > 0 && passedChallenges === 0) {
        state = 'Recall Weak';
        statusCategory = 'Possible knowledge gap';
        riskLevel = 'High';
        evidenceSummary = 'Encountered difficulty passing Similar Logic Challenges.';
      } else {
        state = 'Needs Practice';
        statusCategory = 'Needs practice';
        riskLevel = 'Medium';
        evidenceSummary = 'Practice in progress. Continue active revisions.';
      }

      if (isLimitedEvidence && problemCount === 1 && state !== 'Not Enough Data') {
        evidenceSummary += ` (Based on 1 problem: ${topicProblems[0].title})`;
      }

      return {
        topic,
        state,
        statusCategory,
        problemCount,
        testedProblemCount,
        solvedCount,
        reviewedCount,
        activeRevisionCount,
        lastRevisionDaysAgo,
        avgTestScore,
        latestTestScore,
        previousTestScore: topicProblems[0]?.previousTestScore ?? null,
        avgChallengeScore,
        flashcardRecallRate,
        riskLevel,
        evidenceSummary,
        isLimitedEvidence,
      };
    });

    // --- A2. REVISIONS DUE TODAY (Evidence-based Vault & Recall Data) ---
    const revisionsDue: RevisionDueProblem[] = problemStats
      .filter((p) => {
        if (
          p.openCount === 0 &&
          p.reviewCount === 0 &&
          p.activeRevisionCount === 0 &&
          p.effectiveScore === null &&
          !p.isSolved
        ) {
          return false;
        }

        // If user just completed an active test today and scored >= 75%: it is NOT due for revision today
        if (p.daysSinceRevision === 0 && p.effectiveScore !== null && p.effectiveScore >= 75) {
          return false;
        }

        if (p.activeRevisionCount === 0 && (p.openCount > 0 || p.isSolved)) return true;
        if (p.effectiveScore !== null && p.effectiveScore < 60 && !p.isImproving) return true;
        if (p.daysSinceRevision !== null && p.daysSinceRevision >= 3) return true;

        return false;
      })
      .map((p) => {
        let reason: RevisionDueProblem['reason'] = 'Scheduled Refresh';
        if (p.activeRevisionCount === 0) {
          reason = 'Unrevised';
        } else if (p.effectiveScore !== null && p.effectiveScore < 60 && !p.isImproving) {
          reason = 'Recall Decay';
        }

        return {
          problemId: p.id,
          title: p.title,
          slug: p.slug,
          difficulty: p.difficulty,
          tags: p.tags,
          reason,
          daysSinceRevision: p.daysSinceRevision,
          avgScore: p.effectiveScore,
        };
      })
      .slice(0, 10);

    // --- B. PATTERN EXPOSURE ---
    const patternCounts: Record<string, number> = {};
    for (const pattern of STANDARD_PATTERNS) {
      patternCounts[pattern] = 0;
    }

    for (const p of problemStats) {
      for (const pattern of STANDARD_PATTERNS) {
        const patternLower = pattern.toLowerCase();
        const matchesTag = p.tags.some((t) => patternLower.includes(t.toLowerCase()) || t.toLowerCase().includes(patternLower));
        const matchesPattern = p.intelligence?.coreIdeaPattern?.toLowerCase().includes(patternLower);
        if (matchesTag || matchesPattern) {
          patternCounts[pattern] = (patternCounts[pattern] || 0) + 1;
        }
      }
    }

    const totalPatternHits = Object.values(patternCounts).reduce((a, b) => a + b, 0) || 1;
    const patternExposure: PatternExposureItem[] = Object.entries(patternCounts)
      .filter(([_, count]) => count > 0)
      .map(([pattern, count]) => ({
        pattern,
        count,
        percentage: Math.round((count / totalPatternHits) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    // --- C. REPEATED MISTAKES MEMORY ---
    const mistakeMap: Record<string, { count: number; examples: string[] }> = {
      'Edge Cases & Empty Inputs': { count: 0, examples: [] },
      'Loop Boundaries & Off-by-One': { count: 0, examples: [] },
      'Complexity Analysis (Time/Space)': { count: 0, examples: [] },
      'Two-Pointer & Window Conditions': { count: 0, examples: [] },
      'Base Cases & Recursion Termination': { count: 0, examples: [] },
    };

    for (const p of problemStats) {
      const mistakes = p.intelligence?.commonMistakes || [];
      for (const m of mistakes) {
        const lower = m.toLowerCase();
        if (lower.includes('edge') || lower.includes('empty') || lower.includes('null')) {
          mistakeMap['Edge Cases & Empty Inputs'].count++;
          if (mistakeMap['Edge Cases & Empty Inputs'].examples.length < 2) {
            mistakeMap['Edge Cases & Empty Inputs'].examples.push(`${p.title}: ${m}`);
          }
        } else if (lower.includes('boundary') || lower.includes('index') || lower.includes('off by one')) {
          mistakeMap['Loop Boundaries & Off-by-One'].count++;
          if (mistakeMap['Loop Boundaries & Off-by-One'].examples.length < 2) {
            mistakeMap['Loop Boundaries & Off-by-One'].examples.push(`${p.title}: ${m}`);
          }
        } else if (lower.includes('complexity') || lower.includes('time') || lower.includes('space') || lower.includes('o(')) {
          mistakeMap['Complexity Analysis (Time/Space)'].count++;
          if (mistakeMap['Complexity Analysis (Time/Space)'].examples.length < 2) {
            mistakeMap['Complexity Analysis (Time/Space)'].examples.push(`${p.title}: ${m}`);
          }
        } else if (lower.includes('pointer') || lower.includes('window') || lower.includes('left') || lower.includes('right')) {
          mistakeMap['Two-Pointer & Window Conditions'].count++;
          if (mistakeMap['Two-Pointer & Window Conditions'].examples.length < 2) {
            mistakeMap['Two-Pointer & Window Conditions'].examples.push(`${p.title}: ${m}`);
          }
        } else {
          mistakeMap['Base Cases & Recursion Termination'].count++;
          if (mistakeMap['Base Cases & Recursion Termination'].examples.length < 2) {
            mistakeMap['Base Cases & Recursion Termination'].examples.push(`${p.title}: ${m}`);
          }
        }
      }
    }

    const repeatedMistakes: MistakeMemoryItem[] = Object.entries(mistakeMap)
      .map(([category, data]) => ({
        category,
        count: data.count,
        examples: data.examples,
      }))
      .sort((a, b) => b.count - a.count);

    // --- D. LEARNING BALANCE ---
    let problemSolvingCount = activities.filter((a) => a.activityType.includes('PROBLEM_OPENED') || a.activityType.includes('IMPORT')).length;
    let revisionCount = activities.filter((a) => a.activityType.includes('REVIEW') || a.activityType.includes('VIEWED')).length;
    let recallCount = activities.filter((a) => a.activityType.includes('TEST') || a.activityType.includes('FLASHCARD')).length + attempts.length;
    let practiceCount = activities.filter((a) => a.activityType.includes('CHALLENGE')).length;

    const totalActivities = problemSolvingCount + revisionCount + recallCount + practiceCount;
    const hasActivityData = totalActivities > 0;
    const learningBalance: LearningBalance = {
      hasActivityData,
      problemSolvingPercent: hasActivityData ? Math.round((problemSolvingCount / totalActivities) * 100) : 0,
      revisionPercent: hasActivityData ? Math.round((revisionCount / totalActivities) * 100) : 0,
      recallTestsPercent: hasActivityData ? Math.round((recallCount / totalActivities) * 100) : 0,
      logicPracticePercent: hasActivityData ? Math.round((practiceCount / totalActivities) * 100) : 0,
      summaryExplanation: !hasActivityData
        ? 'No activity data yet. Start reviewing problems, taking active recall tests, or practicing logic to see your balance.'
        : problemSolvingCount > recallCount + practiceCount
        ? 'Your recent activity has focused more on problem solving than active recall.'
        : 'Your revision and recall habits are well-balanced with new problem practice.',
    };

    // --- E. DSA PROFILE SUMMARY ---
    const solvedCount = problems.filter((p) => p.progress[0]?.status === 'Solved' || p.progress[0]?.rememberingTest).length;
    const uniqueTopicsPracticed = distinctTopics.filter((t) => {
      const state = topicStates.find((ts) => ts.topic.toLowerCase() === t.toLowerCase());
      return state && state.problemCount > 0 && state.state !== 'Not Enough Data';
    }).length;

    const vaultRevisions = problemStats.reduce((sum, p) => sum + p.activeRevisionCount + p.reviewCount, 0);

    // User flashcard reviews fetched above
    const flashcardReviewsCount = userFlashcardReviews.length;
    const correctFlashcardsCount = userFlashcardReviews.filter((r) => r.isCorrect).length;
    const flashcardRecallRate =
      flashcardReviewsCount > 0 ? Math.round((correctFlashcardsCount / flashcardReviewsCount) * 100) : null;
    const lastFlashcardReviewedAt =
      userFlashcardReviews[0]?.reviewedAt ? userFlashcardReviews[0].reviewedAt.toISOString() : null;

    // Streak calculation across all real authenticated user activities
    const allActivityDatesRaw = await prisma.learningActivity.findMany({
      where: { userId },
      select: { createdAt: true },
    });

    const activityDates = new Set<string>();
    for (const a of allActivityDatesRaw) {
      const d = formatDateInTimezone(a.createdAt, timeZone);
      if (d) activityDates.add(d);
    }
    for (const att of attempts) {
      const d = formatDateInTimezone(att.completedAt, timeZone);
      if (d) activityDates.add(d);
    }
    for (const fr of userFlashcardReviews) {
      const d = formatDateInTimezone(fr.reviewedAt, timeZone);
      if (d) activityDates.add(d);
    }
    for (const p of problems) {
      for (const prog of p.progress) {
        const dateVal = prog.updatedAt || prog.testCompletedAt || prog.lastActiveRevisionAt;
        if (dateVal) {
          const d = formatDateInTimezone(dateVal, timeZone);
          if (d) activityDates.add(d);
        }
      }
    }

    const todayStr = getTodayDateStr(timeZone);
    const streakResult = calculateStreak(activityDates, todayStr);

    const stats: DsaProfileStats = {
      problemsSolved: solvedCount,
      topicsPracticed: uniqueTopicsPracticed,
      vaultRevisions: vaultRevisions,
      testsCompleted: attempts.length,
      logicChallengesCompleted: activities.filter((a) => a.activityType === 'CHALLENGE_COMPLETED').length,
      flashcardReviewsCount,
      flashcardRecallRate,
      lastFlashcardReviewedAt,
      currentStreakDays: streakResult.currentStreak,
      bestStreakDays: streakResult.bestStreak,
    };

    // --- F. CONFIDENCE VS OBSERVED PERFORMANCE ---
    const currentTopicState = topicStates.find(
      (ts) => ts.topic.toLowerCase() === preferences.currentlyStudying.toLowerCase()
    );

    let mismatch = false;
    let confidenceMessage = `You are focusing on ${preferences.currentlyStudying}. Regular recall checks help lock in muscle memory.`;

    if (
      preferences.confidenceLevel === 'confident' &&
      currentTopicState &&
      currentTopicState.avgTestScore !== null &&
      currentTopicState.avgTestScore < 65
    ) {
      mismatch = true;
      confidenceMessage = `Your confidence in ${preferences.currentlyStudying} is high, but recent recall performance is ${currentTopicState.avgTestScore}%. A short revision session may help reinforce this topic.`;
    } else if (
      preferences.confidenceLevel === 'confident' &&
      currentTopicState &&
      currentTopicState.lastRevisionDaysAgo !== null &&
      currentTopicState.lastRevisionDaysAgo > 10
    ) {
      mismatch = true;
      confidenceMessage = `Your confidence in ${preferences.currentlyStudying} is solid, but you haven't revised it in ${currentTopicState.lastRevisionDaysAgo} days. A 10-minute check will keep it sharp.`;
    } else if (preferences.confidenceLevel === 'feeling_rusty' || preferences.confidenceLevel === 'need_revision') {
      confidenceMessage = `You noted feeling rusty in ${preferences.currentlyStudying}. We'll focus today on low-stress recall to rebuild momentum.`;
    }

    const confidenceComparison: ConfidenceComparison = {
      userConfidence: preferences.confidenceLevel,
      observedRecallScore: currentTopicState?.avgTestScore || null,
      mismatchDetected: mismatch,
      message: confidenceMessage,
    };

    return {
      userId,
      currentlyStudying: preferences.currentlyStudying,
      confidenceLevel: preferences.confidenceLevel,
      focusToday: preferences.focusToday,
      dailyTimeBudgetMinutes: preferences.dailyTimeBudgetMinutes,
      topicsStudied: preferences.topicsStudied,
      struggleAreas: preferences.struggleAreas,
      excludedTopics: preferences.excludedTopics,
      lastCheckInAt: preferences.lastCheckInAt ? preferences.lastCheckInAt.toISOString() : null,
      stats,
      learningBalance,
      topicStates,
      patternExposure: patternExposure.slice(0, 6),
      repeatedMistakes: repeatedMistakes.slice(0, 5),
      confidenceComparison,
      revisionsDue,
      recentProblems: problemStats.slice(0, 15).map(({ intelligence, ...rest }) => rest),
    };
  },

  /**
   * Generates a factual, real-data Dashboard Overview for the authenticated user.
   */
  async getDashboardOverview(userId: string, timeZone?: string): Promise<DashboardOverviewResponse> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });

    const structuredProfile = await this.getStructuredLearningProfile(userId, timeZone);

    // 1. Fetch user problems with tags and progress
    const userProblems = await prisma.problem.findMany({
      where: {
        OR: [
          { userId },
          { solutions: { some: { userId } } },
          { progress: { some: { userId } } },
          { flashcards: { some: { userId } } },
        ],
      },
      include: {
        progress: { where: { userId } },
        tags: { include: { tag: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 2. Fetch remembering attempts
    const attempts = await prisma.rememberingAttempt.findMany({
      where: { userId },
      include: { problem: true },
      orderBy: { completedAt: 'desc' },
    });

    // 3. Fetch learning activities
    const activities = await prisma.learningActivity.findMany({
      where: { userId },
      include: { problem: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    // 4. Continue Problem Logic:
    let continueProblem: DashboardOverviewResponse['continueProblem'] = null;
    const unfinishedWithProgress = userProblems
      .filter((p) => p.progress[0] && p.progress[0].status !== 'Solved' && !p.progress[0].rememberingTest)
      .sort((a, b) => new Date(b.progress[0]!.updatedAt).getTime() - new Date(a.progress[0]!.updatedAt).getTime());

    if (unfinishedWithProgress.length > 0) {
      const p = unfinishedWithProgress[0];
      continueProblem = {
        id: p.id,
        title: p.title,
        slug: p.slug,
        difficulty: String(p.difficulty),
        tags: p.tags.map((t) => t.tag.name),
      };
    } else if (userProblems.length > 0) {
      const p = userProblems[0];
      continueProblem = {
        id: p.id,
        title: p.title,
        slug: p.slug,
        difficulty: String(p.difficulty),
        tags: p.tags.map((t) => t.tag.name),
      };
    }

    // 5. 7-Day Weekly Activity:
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dateCounts = new Map<string, number>();

    const todayStr = getTodayDateStr(timeZone);
    let cur = todayStr;
    const weekDates: string[] = [];
    for (let i = 0; i < 7; i++) {
      weekDates.unshift(cur);
      cur = getPreviousDateStr(cur);
    }

    for (const dStr of weekDates) {
      dateCounts.set(dStr, 0);
    }

    for (const a of activities) {
      const dStr = formatDateInTimezone(a.createdAt, timeZone);
      if (dateCounts.has(dStr)) {
        dateCounts.set(dStr, (dateCounts.get(dStr) || 0) + 1);
      }
    }
    for (const att of attempts) {
      const dStr = formatDateInTimezone(att.completedAt, timeZone);
      if (dateCounts.has(dStr)) {
        dateCounts.set(dStr, (dateCounts.get(dStr) || 0) + 1);
      }
    }
    for (const p of userProblems) {
      for (const prog of p.progress) {
        const dateVal = prog.updatedAt || prog.testCompletedAt || prog.lastActiveRevisionAt;
        if (dateVal) {
          const dStr = formatDateInTimezone(dateVal, timeZone);
          if (dateCounts.has(dStr)) {
            dateCounts.set(dStr, (dateCounts.get(dStr) || 0) + 1);
          }
        }
      }
    }

    const weeklyActivity = Array.from(dateCounts.entries()).map(([dateStr, count]) => {
      const [year, month, day] = dateStr.split('-').map(Number);
      const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
      return {
        day: weekDays[d.getUTCDay()],
        date: dateStr,
        count,
      };
    });

    // 6. Recent Activity Feed:
    const recentActivityList: DashboardOverviewResponse['recentActivity'] = [];

    for (const a of activities.slice(0, 10)) {
      let type: DashboardOverviewResponse['recentActivity'][0]['type'] = 'vault_revision';
      let summary = 'Updated vault progress';
      if (a.activityType.includes('TEST')) {
        type = 'test_completed';
        summary = 'Completed Remembering Test';
      } else if (a.activityType.includes('CHALLENGE')) {
        type = 'challenge_completed';
        summary = 'Completed Similar Logic Challenge';
      } else if (a.activityType.includes('SOLVE')) {
        type = 'problem_solved';
        summary = 'Solved problem';
      } else if (a.activityType.includes('REVIEW')) {
        type = 'vault_revision';
        summary = 'Reviewed logic & pitfalls';
      }

      recentActivityList.push({
        type,
        date: a.createdAt.toISOString(),
        problemTitle: a.problem?.title || 'Knowledge Vault',
        summary,
        score: (a.metadata as any)?.score || null,
      });
    }

    for (const att of attempts.slice(0, 5)) {
      let score: number | null = null;
      const match = att.output?.match(/Score:\s*(\d+)/i) || att.code?.match(/Quiz:\s*(\d+)%/i);
      if (match) score = parseInt(match[1], 10);
      else score = att.result === 'Passed' ? 100 : 40;

      recentActivityList.push({
        type: 'test_completed',
        date: att.completedAt.toISOString(),
        problemTitle: att.problem?.title || 'Remembering Test',
        summary: `Scored ${score}% in Active Recall`,
        score,
      });
    }

    recentActivityList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const uniqueRecentActivity = recentActivityList.slice(0, 10);

    // 7. Dynamic Achievements Engine with Idempotent Certificates:
    const totalProblems = userProblems.length;
    const testsCount = structuredProfile.stats.testsCompleted;
    const challengesCount = structuredProfile.stats.logicChallengesCompleted;
    const streakDays = structuredProfile.stats.currentStreakDays;
    const revisionsCount = structuredProfile.stats.vaultRevisions;

    let maxQuizScore = 0;
    for (const att of attempts) {
      const match = att.output?.match(/Score:\s*(\d+)/i) || att.code?.match(/Quiz:\s*(\d+)%/i);
      const score = match ? parseInt(match[1], 10) : att.result === 'Passed' ? 100 : 0;
      if (score > maxQuizScore) maxQuizScore = score;
    }

    const achievementDefinitions = [
      {
        key: 'first_import',
        title: 'First Problem Imported',
        description: 'Cataloged your first coding problem into the AlgoStack Knowledge Vault.',
        category: 'Vault Foundation',
        icon: 'Import',
        target: 1,
        progress: Math.min(totalProblems, 1),
        certificateTitle: 'Certificate of Achievement — First Problem Imported',
      },
      {
        key: 'vault_explorer',
        title: 'Vault Explorer',
        description: 'Added 5 algorithmic problems to your personal Knowledge Vault.',
        category: 'Vault Foundation',
        icon: 'BookOpen',
        target: 5,
        progress: Math.min(totalProblems, 5),
        certificateTitle: 'Certificate of Achievement — Vault Explorer',
      },
      {
        key: 'first_test',
        title: 'Active Recall Pioneer',
        description: 'Completed your first 15-question Active Recall quiz.',
        category: 'Active Recall',
        icon: 'Brain',
        target: 1,
        progress: Math.min(testsCount, 1),
        certificateTitle: 'Certificate of Achievement — Active Recall Pioneer',
      },
      {
        key: 'recall_master',
        title: 'Recall Master',
        description: 'Scored 80% or higher on an active recall assessment.',
        category: 'Active Recall',
        icon: 'Trophy',
        target: 1,
        progress: maxQuizScore >= 80 ? 1 : 0,
        certificateTitle: 'Certificate of Excellence — High-Score Active Recall',
      },
      {
        key: 'first_challenge',
        title: 'Logic Challenger',
        description: 'Completed your first Similar Logic Challenge to verify invariant transfer.',
        category: 'Problem Solving',
        icon: 'Zap',
        target: 1,
        progress: Math.min(challengesCount, 1),
        certificateTitle: 'Certificate of Achievement — Logic Challenger',
      },
      {
        key: 'double_challenge',
        title: 'Algorithm Architect',
        description: 'Successfully passed 2 Similar Logic Challenges across problem sets.',
        category: 'Problem Solving',
        icon: 'Target',
        target: 2,
        progress: Math.min(challengesCount, 2),
        certificateTitle: 'Certificate of Mastery — Algorithm Architect',
      },
      {
        key: 'streak_starter',
        title: 'Consistency Spark',
        description: 'Maintained a verified 3-day consecutive study streak.',
        category: 'Dedication',
        icon: 'Flame',
        target: 3,
        progress: Math.min(streakDays, 3),
        certificateTitle: 'Certificate of Achievement — 3-Day Consistency',
      },
      {
        key: 'vault_revisionist',
        title: 'Vault Revisionist',
        description: 'Completed 5 active revisions or review sessions in the Knowledge Vault.',
        category: 'Memory Retention',
        icon: 'RefreshCw',
        target: 5,
        progress: Math.min(revisionsCount, 5),
        certificateTitle: 'Certificate of Dedication — Knowledge Vault Revisionist',
      },
    ];

    const existingAchievements = await prisma.learningAchievement.findMany({
      where: { userId },
    });
    const achMap = new Map(existingAchievements.map((a) => [a.achievementKey, a]));

    const recipientName = user?.name?.trim() || 'AlgoStack Engineer';
    const finalAchievements: UserAchievementItem[] = [];

    for (const def of achievementDefinitions) {
      const isCompleted = def.progress >= def.target;
      const percent = Math.min(100, Math.round((def.progress / def.target) * 100));

      if (isCompleted) {
        let record = achMap.get(def.key);
        if (!record) {
          try {
            record = await prisma.learningAchievement.create({
              data: {
                userId,
                achievementKey: def.key,
                unlockedAt: new Date(),
              },
            });
            achMap.set(def.key, record);
          } catch (e: any) {
            record = (await prisma.learningAchievement.findUnique({
              where: { uq_user_achievement: { userId, achievementKey: def.key } },
            })) || undefined;
          }
        }

        const unlockedAtIso = record ? record.unlockedAt.toISOString() : new Date().toISOString();
        const certId = record ? `CERT-ACH-${record.id.slice(0, 8).toUpperCase()}` : `CERT-ACH-${Date.now().toString(36).toUpperCase()}`;

        finalAchievements.push({
          key: def.key,
          title: def.title,
          description: def.description,
          category: def.category,
          icon: def.icon,
          state: 'COMPLETED',
          progress: def.target,
          target: def.target,
          percent: 100,
          unlockedAt: unlockedAtIso,
          certificate: {
            certificateId: certId,
            achievementKey: def.key,
            achievementTitle: def.title,
            achievementDescription: def.description,
            certificateTitle: def.certificateTitle,
            recipientName,
            completedAt: unlockedAtIso,
            verificationSeal: 'ALGOSTACK VERIFIED',
          },
        });
      } else {
        finalAchievements.push({
          key: def.key,
          title: def.title,
          description: def.description,
          category: def.category,
          icon: def.icon,
          state: def.progress > 0 ? 'IN_PROGRESS' : 'LOCKED',
          progress: def.progress,
          target: def.target,
          percent,
          unlockedAt: null,
          certificate: null,
        });
      }
    }

    const stateOrder: Record<string, number> = { COMPLETED: 0, IN_PROGRESS: 1, LOCKED: 2 };
    finalAchievements.sort((a, b) => stateOrder[a.state] - stateOrder[b.state]);

    return {
      user: {
        id: userId,
        name: recipientName,
        email: user?.email || '',
      },
      stats: {
        solvedCount: structuredProfile.stats.problemsSolved,
        problemsCount: totalProblems,
        revisionDueCount: structuredProfile.revisionsDue?.length || 0,
        currentStreakDays: structuredProfile.stats.currentStreakDays,
        bestStreakDays: structuredProfile.stats.bestStreakDays,
        masteryPercent: totalProblems > 0 ? Math.round((structuredProfile.stats.problemsSolved / totalProblems) * 100) : 0,
        testsCompleted: structuredProfile.stats.testsCompleted,
        challengesCompleted: structuredProfile.stats.logicChallengesCompleted,
        vaultRevisions: structuredProfile.stats.vaultRevisions,
      },
      weeklyActivity,
      recentActivity: uniqueRecentActivity,
      continueProblem,
      achievements: finalAchievements,
    };
  },
};

