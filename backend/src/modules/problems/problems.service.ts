import { problemsRepository } from './problems.repository.js';
import { prisma } from '../../utils/prisma.js';
import { logger } from '../../utils/logger.js';
import { aiService } from '../ai/ai.service.js';
import { grokService } from '../ai/grok.service.js';
import { learningRepository } from '../learning/learning.repository.js';
import { executionService } from '../execution/execution.service.js';
import { normalizeExecutionLanguage } from '../execution/execution.types.js';
import { fetchLeetCodeProblem, ProcessedProblemStatement } from './problemStatementProcessor.js';
import {
  ProblemStatus,
  VaultLanguage,
  NoteType,
  CodeLanguage,
  Difficulty,
  ImportStatus,
} from '../../generated/prisma/enums.js';
import {
  CreateProblemDTO,
  UpdateProblemDTO,
  SaveNoteDTO,
  UpdateProgressDTO,
  SaveAttemptDTO,
  SaveSolutionDTO,
  ProblemImportDTO,
} from './problems.types.js';
import { NotFoundError, BadRequestError, ForbiddenError } from '../../utils/errors.js';
import { detectProblemPattern } from './patternDetector.js';

const statementCache = new Map<string, ProcessedProblemStatement>();

// Helper to convert DB enums to frontend string types
function mapProblemStatus(status: ProblemStatus): string {
  switch (status) {
    case 'Not_Started':
      return 'Not Started';
    case 'In_Progress':
      return 'In Progress';
    case 'Needs_Review':
      return 'Needs Review';
    default:
      return status; // Draft, Solved match
  }
}

// Helper to convert frontend string statuses to DB enums
function mapStatusToEnum(status?: string): ProblemStatus | undefined {
  if (!status) return undefined;
  switch (status) {
    case 'Not Started':
      return ProblemStatus.Not_Started;
    case 'In Progress':
      return ProblemStatus.In_Progress;
    case 'Needs Review':
      return ProblemStatus.Needs_Review;
    default:
      return status as ProblemStatus; // Draft, Solved match
  }
}

function mapNoteTypeToEnum(type: string): NoteType {
  if (type === 'future-me' || type === 'future_me') {
    return NoteType.future_me;
  }
  return NoteType.personal;
}

function mapNoteTypeToString(type: NoteType): string {
  if (type === NoteType.future_me) {
    return 'future-me';
  }
  return 'personal';
}

function normalizeOutput(out?: string): string {
  if (!out) return '';
  let trimmed = out.trim().replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (trimmed.toLowerCase() === 'true' || trimmed === '1') return 'true';
  if (trimmed.toLowerCase() === 'false' || trimmed === '0') return 'false';
  try {
    const parsed = JSON.parse(trimmed);
    return JSON.stringify(parsed);
  } catch {}
  try {
    const sanitized = trimmed
      .replace(/'/g, '"')
      .replace(/\{/g, '[')
      .replace(/\}/g, ']');
    const parsed = JSON.parse(sanitized);
    return JSON.stringify(parsed);
  } catch {}
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    trimmed = trimmed.slice(1, -1);
  }
  return trimmed;
}

async function validatePracticeChallenge(challenge: any, lang: string): Promise<boolean> {
  if (!challenge || !challenge.title || !challenge.description || !challenge.solutionCode) {
    return false;
  }
  const visible = (challenge.visibleTestCases as any[]) || [];
  const hidden = (challenge.hiddenTestCases as any[]) || [];
  if (visible.length < 2 || hidden.length < 2) {
    return false;
  }

  const allTests = [...visible, ...hidden];
  for (const tc of allTests) {
    if (!tc || typeof tc.input !== 'string' || typeof tc.output !== 'string') {
      return false;
    }
    try {
      const res = await executionService.run({
        language: normalizeExecutionLanguage(lang),
        code: challenge.solutionCode,
        input: tc.input,
      });

      if (res.compileError) {
        logger.warn(
          { title: challenge.title, error: res.compileError || res.stderr },
          '[ProblemsService] Challenge reference solution failed compilation/execution during validation'
        );
        return false;
      }

      const actual = normalizeOutput(res.output);
      const expected = normalizeOutput(tc.output);
      if (actual !== expected) {
        logger.warn(
          { title: challenge.title, input: tc.input, expected, actual },
          '[ProblemsService] Challenge reference solution output did not match expected test output'
        );
        return false;
      }
    } catch (e: any) {
      logger.warn(
        { title: challenge.title, error: e?.message },
        '[ProblemsService] Exception while validating challenge reference solution'
      );
      return false;
    }
  }

  return true;
}

export const problemsService = {
  async listProblems(userId: string) {
    const problems = await problemsRepository.listProblems(userId);
    
    // Fetch all user solutions for this user
    const userSolutions = await prisma.userSolution.findMany({
      where: { userId },
      orderBy: { submissionDate: 'asc' }, // oldest first so Copy #1 is oldest
    });

    // Fetch user progress to map status
    const progressList = await prisma.vaultProgress.findMany({
      where: { userId },
    });

    const progressMap = progressList.reduce((acc, curr) => {
      acc[curr.problemId] = mapProblemStatus(curr.status);
      return acc;
    }, {} as Record<string, string>);

    const resultList: any[] = [];

    for (const problem of problems) {
      const problemSolutions = userSolutions.filter((s) => s.problemId === problem.id);

      if (problemSolutions.length === 0) {
        resultList.push({
          id: problem.slug, // Use slug for navigation
          slug: problem.slug,
          title: problem.title,
          difficulty: problem.difficulty,
          tags: problem.tags.map((pt: any) => pt.tag.name),
          status: progressMap[problem.id] || 'Not Started',
          acceptanceRate: Number(problem.acceptanceRate),
          description: problem.description,
          constraints: problem.constraints,
          relatedProblemIds: [],
          sourceUrl: problem.sourceUrl,
        });
      } else {
        problemSolutions.forEach((solution, index) => {
          const langLabel = solution.language === CodeLanguage.Cpp ? 'C++' : solution.language;
          resultList.push({
            id: solution.id, // Return solution/import UUID as id!
            slug: problem.slug,
            title: `${problem.title} (Copy #${index + 1} - ${langLabel})`,
            difficulty: problem.difficulty,
            tags: problem.tags.map((pt: any) => pt.tag.name),
            status: progressMap[problem.id] || 'Not Started',
            acceptanceRate: Number(problem.acceptanceRate),
            description: problem.description,
            constraints: problem.constraints,
            relatedProblemIds: [],
            sourceUrl: problem.sourceUrl,
          });
        });
      }
    }

    return resultList;
  },

  async getProblem(idOrSlug: string, userId: string) {
    const problem = await problemsRepository.findProblemByIdOrSlug(idOrSlug, userId);
    if (!problem) {
      throw new NotFoundError(`Problem with ID or slug '${idOrSlug}' not found.`);
    }

    const progress = await problemsRepository.findProgress(userId, problem.id);

    return {
      id: problem.id,
      slug: problem.slug,
      title: problem.title,
      difficulty: problem.difficulty,
      tags: problem.tags.map((pt: any) => pt.tag.name),
      status: progress ? mapProblemStatus(progress.status) : 'Not Started',
      acceptanceRate: Number(problem.acceptanceRate),
      description: problem.description,
      constraints: problem.constraints,
      relatedProblemIds: [],
      sourceUrl: problem.sourceUrl,
    };
  },

  async getProblemStatement(idOrSlug: string, userId?: string): Promise<ProcessedProblemStatement> {
    const isUuid = (str: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);

    let problem: any = null;
    if (userId) {
      problem = await problemsRepository.findProblemByIdOrSlug(idOrSlug, userId).catch(() => null);
    } else {
      problem = await prisma.problem.findFirst({
        where: isUuid(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug },
      }).catch(() => null);
    }

    const slug = problem?.slug || idOrSlug;

    // 1. Check in-memory cache
    if (statementCache.has(slug)) {
      return statementCache.get(slug)!;
    }
    if (statementCache.has(idOrSlug)) {
      return statementCache.get(idOrSlug)!;
    }

    // 2. Fetch and parse deterministically from LeetCode GraphQL
    const fetched = await fetchLeetCodeProblem(slug);

    if (fetched && fetched.description) {
      statementCache.set(slug, fetched);
      if (problem?.id) {
        statementCache.set(problem.id, fetched);
      }

      // Update DB record with clean description and constraints if available
      if (problem) {
        await prisma.problem.update({
          where: { id: problem.id },
          data: {
            description: fetched.description,
            constraints: fetched.constraints,
          },
        }).catch(() => {});
      }

      return fetched;
    }

    // 3. Fallback: if LeetCode fetch fails, check if we have description in DB
    if (problem && problem.description) {
      const fallback: ProcessedProblemStatement = {
        title: problem.title,
        difficulty: problem.difficulty,
        description: problem.description,
        constraints: problem.constraints || [],
        example: {
          input: '',
          output: '',
          explanation: '',
        },
        sourceUrl: problem.sourceUrl || `https://leetcode.com/problems/${slug}/`,
      };
      statementCache.set(slug, fallback);
      return fallback;
    }

    // 4. If neither LeetCode nor DB has the problem, return 404 (do not call AI)
    throw new NotFoundError(`Problem statement for '${idOrSlug}' could not be found or fetched.`);
  },

  async createProblem(userId: string, dto: CreateProblemDTO) {
    // Check if slug is already taken
    const existing = await prisma.problem.findFirst({
      where: { slug: dto.slug, OR: [{ userId: null }, { userId }] },
    });
    if (existing) {
      throw new BadRequestError(`Problem with slug '${dto.slug}' already exists.`);
    }

    const problem = await problemsRepository.createProblem({ ...dto, userId });

    // Initialize blank progress
    await problemsRepository.saveProgress(userId, problem.id, {
      status: ProblemStatus.Not_Started,
      language: VaultLanguage.cpp,
    });

    // Detect algorithmic pattern using multi-signal detector
    const detected = detectProblemPattern({
      title: dto.title,
      slug: dto.slug,
      tags: dto.tags,
      description: dto.description,
      constraints: dto.constraints,
    });
    const detectedCorePattern = detected.primaryPattern !== 'Needs classification'
      ? detected.primaryPattern
      : (dto.tags?.[0] || 'General');

    // Create a placeholder problem intelligence record
    await prisma.problemIntelligence.create({
      data: {
        problemId: problem.id,
        generatedBy: 'seed',
        cacheKey: `${problem.slug}:v2`,
        coreIdeaPattern: detectedCorePattern,
        coreIdeaIntuition: 'Imported solution waiting for AI breakdown pass.',
        coreIdeaKeyInsight: 'Original source code captured in solutions repository.',
        solutionHub: [
          {
            label: 'Brute Force',
            approach: 'Initial imported approach. Full analysis pending.',
            steps: ['Review code', 'Analyze complexity'],
            timeComplexity: 'Pending',
            spaceComplexity: 'Pending',
          },
          {
            label: 'Optimal',
            approach: 'Imported optimal accepted code.',
            steps: ['Verify correctness', 'Compare patterns'],
            timeComplexity: 'Pending',
            spaceComplexity: 'Pending',
          },
        ],
        commonMistakes: ['AI analysis pending.'],
        interviewTips: ['Practice runtime walkthroughs.'],
      },
    });

    return this.getProblem(problem.id, userId);
  },

  async updateProblem(idOrSlug: string, userId: string, dto: UpdateProblemDTO) {
    await problemsRepository.updateProblem(idOrSlug, userId, dto);
    return this.getProblem(idOrSlug, userId);
  },

  async listNotes(userId: string, idOrSlug: string) {
    const notes = await problemsRepository.listNotesForProblem(userId, idOrSlug);
    return notes.map((n) => ({
      id: n.id,
      problemId: idOrSlug,
      type: mapNoteTypeToString(n.type),
      body: n.body,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    }));
  },

  async saveNote(userId: string, idOrSlug: string, dto: SaveNoteDTO) {
    const dbType = mapNoteTypeToEnum(dto.type);
    const note = await problemsRepository.saveNote(userId, idOrSlug, dbType, dto.body);

    // Sync vault progress notesAdded state
    await problemsRepository.saveProgress(userId, idOrSlug, {
      notesAdded: true,
    });

    return {
      id: note.id,
      problemId: idOrSlug,
      type: mapNoteTypeToString(note.type),
      body: note.body,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
    };
  },

  async getProgress(userId: string, idOrSlug: string) {
    const progress = await problemsRepository.findProgress(userId, idOrSlug);

    if (!progress) {
      return {
        problemId: idOrSlug,
        language: VaultLanguage.cpp,
        problemReview: false,
        logicReview: false,
        rememberingTest: false,
        notesAdded: false,
        updatedAt: new Date().toISOString(),
      };
    }

    return {
      problemId: idOrSlug,
      status: mapProblemStatus(progress.status),
      language: progress.language,
      problemReview: progress.problemReview,
      logicReview: progress.logicReview,
      rememberingTest: progress.rememberingTest,
      notesAdded: progress.notesAdded,
      testDraftCode: progress.testDraftCode || undefined,
      testDurationSeconds: progress.testDurationSeconds || undefined,
      testCompletedAt: progress.testCompletedAt || undefined,
      updatedAt: progress.updatedAt.toISOString(),
    };
  },

  async updateProgress(userId: string, idOrSlug: string, dto: UpdateProgressDTO) {
    const dbStatus = mapStatusToEnum(dto.status);

    const progress = await problemsRepository.saveProgress(userId, idOrSlug, {
      ...dto,
      status: dbStatus,
    });

    return {
      problemId: idOrSlug,
      status: mapProblemStatus(progress.status),
      language: progress.language,
      problemReview: progress.problemReview,
      logicReview: progress.logicReview,
      rememberingTest: progress.rememberingTest,
      notesAdded: progress.notesAdded,
      testDraftCode: progress.testDraftCode || undefined,
      testDurationSeconds: progress.testDurationSeconds || undefined,
      testCompletedAt: progress.testCompletedAt || undefined,
      updatedAt: progress.updatedAt.toISOString(),
    };
  },

  async completeRememberingTest(userId: string, idOrSlug: string, dto: SaveAttemptDTO) {
    // Save attempt
    await problemsRepository.saveAttempt(userId, idOrSlug, dto);

    // Save progress updates
    const progress = await problemsRepository.saveProgress(userId, idOrSlug, {
      rememberingTest: true,
      testDraftCode: dto.code,
      testDurationSeconds: dto.durationSeconds,
      testCompletedAt: dto.completedAt || new Date(),
      status: ProblemStatus.Solved,
    });

    // Invalidate stale study plan cache
    await learningRepository.clearStudyPlanCache(userId);

    return {
      problemId: idOrSlug,
      status: mapProblemStatus(progress.status),
      language: progress.language,
      problemReview: progress.problemReview,
      logicReview: progress.logicReview,
      rememberingTest: progress.rememberingTest,
      notesAdded: progress.notesAdded,
      testDraftCode: progress.testDraftCode || undefined,
      testDurationSeconds: progress.testDurationSeconds || undefined,
      testCompletedAt: progress.testCompletedAt || undefined,
      updatedAt: progress.updatedAt.toISOString(),
    };
  },

  async getLatestSolution(userId: string, idOrSlug: string) {
    const isUuid = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);

    let solution: any = null;
    if (isUuid(idOrSlug)) {
      solution = await prisma.userSolution.findFirst({
        where: { id: idOrSlug, userId },
      });
    }

    if (!solution) {
      solution = await problemsRepository.findLatestSolution(userId, idOrSlug);
    }

    if (!solution) {
      throw new NotFoundError(`No solution saved for identifier ${idOrSlug}.`);
    }

    return {
      id: solution.id,
      problemId: solution.problemId,
      userId: solution.userId,
      sourceCode: solution.sourceCode,
      language: solution.language,
      submissionDate: solution.submissionDate,
      importedFromLeetcode: solution.importedFromLeetcode,
      createdAt: solution.createdAt,
      updatedAt: solution.updatedAt,
    };
  },

  async saveSolution(userId: string, idOrSlug: string, dto: SaveSolutionDTO) {
    const solution = await problemsRepository.saveSolution(userId, idOrSlug, dto);

    // Update progress status to In_Progress if it's currently Not_Started
    const progress = await problemsRepository.findProgress(userId, idOrSlug);
    if (!progress || progress.status === ProblemStatus.Not_Started) {
      await problemsRepository.saveProgress(userId, idOrSlug, {
        status: ProblemStatus.In_Progress,
      });
    }

    // Invalidate stale study plan cache
    await learningRepository.clearStudyPlanCache(userId);

    return {
      id: solution.id,
      problemId: idOrSlug,
      userId: solution.userId,
      sourceCode: solution.sourceCode,
      language: solution.language,
      submissionDate: solution.submissionDate,
      importedFromLeetcode: solution.importedFromLeetcode,
      createdAt: solution.createdAt,
      updatedAt: solution.updatedAt,
    };
  },

  async importProblem(userId: string, dto: ProblemImportDTO) {
    logger.info(
      { userId, slug: dto.slug, title: dto.title, language: dto.language },
      '[Import Pipeline] Received problem import request'
    );

    // 1. Audit Log Creation
    const auditLog = await problemsRepository.createImportLog(userId, dto);
    logger.info({ userId, auditLogId: auditLog.id, slug: dto.slug }, '[Import Pipeline] Audit log created');

    // 2. Conflict Checks: Look up problem globally in catalog by slug (slug is unique)
    let problem = await prisma.problem.findUnique({
      where: { slug: dto.slug },
    });

    const isNew = !problem;
    const now = new Date();

    // Map difficulty safely to enum
    const diffStr = (dto.difficulty || '').toLowerCase().trim();
    const mappedDifficulty: Difficulty =
      diffStr.includes('easy') ? Difficulty.Easy
      : diffStr.includes('hard') ? Difficulty.Hard
      : Difficulty.Medium;

    if (isNew) {
      // Create Problem in shared catalog (userId: null) so all users can access and practice it
      problem = await problemsRepository.createProblem({
        slug: dto.slug,
        title: dto.title,
        difficulty: mappedDifficulty,
        description: 'Imported from LeetCode. Solution code captured in vault.',
        sourceUrl: dto.url,
        tags: dto.tags,
        userId: null,
      });
      logger.info({ slug: problem.slug, problemId: problem.id }, '[Import Pipeline] New problem created in catalog');
    } else {
      logger.info({ slug: problem!.slug, problemId: problem!.id }, '[Import Pipeline] Problem found in catalog');
    }

    // Connect/upsert solution code with flexible language mapping
    const langLower = (dto.language || '').toLowerCase().trim();
    const mappedCodeLanguage =
      langLower.includes('python') ? CodeLanguage.Python
      : langLower.includes('java') && !langLower.includes('script') ? CodeLanguage.Java
      : langLower.includes('javascript') || langLower.includes('typescript') || langLower.includes('js') || langLower.includes('ts') ? CodeLanguage.JavaScript
      : CodeLanguage.Cpp;

    const mappedVaultLanguage =
      mappedCodeLanguage === CodeLanguage.Python ? VaultLanguage.python
      : mappedCodeLanguage === CodeLanguage.Java ? VaultLanguage.java
      : VaultLanguage.cpp;

    // 3. Check if user already has an identical imported solution
    const existingSolution = await prisma.userSolution.findFirst({
      where: { userId, problemId: problem!.id },
      orderBy: { submissionDate: 'desc' },
    });

    if (existingSolution) {
      const isSameCode = existingSolution.sourceCode.trim() === dto.code.trim();
      const isSameLang = existingSolution.language === mappedCodeLanguage;

      if (isSameCode && isSameLang) {
        logger.info(
          { userId, problemId: problem!.id, slug: problem!.slug, solutionId: existingSolution.id },
          '[Import Pipeline] Identical solution already exists. Returning existing solution.'
        );

        // Ensure progress exists
        const existingProgress = await problemsRepository.findProgress(userId, problem!.id);
        if (!existingProgress) {
          await problemsRepository.saveProgress(userId, problem!.id, {
            status: ProblemStatus.Solved,
            language: mappedVaultLanguage,
          });
        }

        return {
          success: true,
          alreadyImported: true,
          message: 'Problem already imported',
          problemId: problem!.id,
          slug: problem!.slug,
          solutionId: existingSolution.id,
          isNewImport: false,
          auditLogId: auditLog.id,
          vaultUrl: `/vault/${problem!.slug}`,
        };
      }
    }

    // 4. Save new/updated solution for this user
    const solution = await problemsRepository.saveSolution(userId, problem!.id, {
      sourceCode: dto.code,
      language: mappedCodeLanguage,
      submissionDate: now,
      importedFromLeetcode: true,
    });

    if (dto.notes) {
      await problemsRepository.saveNote(userId, problem!.id, NoteType.personal, dto.notes);
    }

    // 5. Initialize or update progress for this user & problem
    const existingProgress = await problemsRepository.findProgress(userId, problem!.id);
    if (!existingProgress) {
      await problemsRepository.saveProgress(userId, problem!.id, {
        status: ProblemStatus.Solved,
        language: mappedVaultLanguage,
      });
    }

    logger.info(
      { userId, problemId: problem!.id, slug: problem!.slug, solutionId: solution.id },
      '[Import Pipeline] User solution and vault progress persisted successfully'
    );

    // Invalidate stale study plan cache
    await learningRepository.clearStudyPlanCache(userId);

    return {
      success: true,
      alreadyImported: false,
      message: 'Problem imported successfully',
      problemId: problem!.id,
      slug: problem!.slug,
      solutionId: solution.id,
      isNewImport: isNew,
      auditLogId: auditLog.id,
      vaultUrl: `/vault/${problem!.slug}`,
    };
  },

  async getOrCreatePracticeProblem(problemIdOrSlug: string, language: string, userId: string) {
    const problem = await problemsRepository.findProblemByIdOrSlug(problemIdOrSlug, userId);

    if (!problem) {
      throw new NotFoundError('Problem not found');
    }

    const concept = problem.tags?.[0]?.tag?.name || problem.tags?.[0] || 'General';
    const normLang = normalizeExecutionLanguage(language);
    const langVariants = [language, normLang, normLang === 'cpp' ? 'C++' : normLang, normLang === 'c' ? 'C' : normLang, 'C  '];

    // 1. Check existing cached challenges in database for this specific user + problem + language
    let existing = await (prisma as any).practiceProblem.findMany({
      where: {
        problemId: problem.id,
        userId: userId,
        language: { in: langVariants },
        difficulty: 'Easy',
      },
      orderBy: { createdAt: 'asc' },
    });

    // 2. If fewer than 2 found, check for challenges for this problem and language for this user or shared
    if (!existing || existing.length < 2) {
      const langMatches = await (prisma as any).practiceProblem.findMany({
        where: {
          problemId: problem.id,
          language: { in: langVariants },
          difficulty: 'Easy',
          OR: [{ userId }, { userId: null }],
        },
        orderBy: { createdAt: 'asc' },
      });

      if (langMatches && langMatches.length > 0) {
        existing = langMatches;
      }
    }

    // 3. If still fewer than 2, check for existing practice problems for this problem scoped to user or shared
    if (!existing || existing.length === 0) {
      const anyExisting = await (prisma as any).practiceProblem.findMany({
        where: {
          problemId: problem.id,
          OR: [{ userId }, { userId: null }],
        },
        orderBy: { createdAt: 'asc' },
      });

      if (anyExisting && anyExisting.length > 0) {
        existing = anyExisting;
      }
    }

    // Fast structural validation (ensures valid title, description, starterCode, test cases without calling external compilers)
    const validExisting = (existing || []).filter((item: any) => {
      const visible = (item.visibleTestCases as any[]) || [];
      return (
        item &&
        item.title &&
        item.title.trim().length > 0 &&
        item.description &&
        item.description.trim().length > 0 &&
        item.starterCode &&
        item.starterCode.trim().length > 0 &&
        visible.length >= 1
      );
    });

    if (validExisting.length >= 1) {
      console.log(`[ProblemsService] Existing challenges found — loading from database for problem "${problem.title}" (${problem.id}), user: ${userId}`);
      logger.info(
        { problemId: problem.id, userId, count: validExisting.length },
        'Existing challenges found — loading from database'
      );

      const publicChallenges = validExisting.slice(0, 2).map((item: any) => {
        const { hiddenTestCases, solutionCode, ...publicData } = item;
        return publicData;
      });

      return {
        challenges: publicChallenges,
        ...publicChallenges[0],
      };
    }

    // 2. Generate fresh challenges via Grok if fewer than 2 valid challenges exist
    console.log(`[ProblemsService] No challenges found — generating new challenges for problem "${problem.title}" (${problem.id}), user: ${userId}`);
    logger.info(
      { problemId: problem.id, userId },
      'No challenges found — generating new challenges'
    );

    const promptLang = normLang === 'cpp' ? 'C++' : normLang === 'java' ? 'Java' : normLang === 'c' ? 'C' : 'Python';
    const savedChallenges: any[] = validExisting.map((item: any) => {
      const { hiddenTestCases, solutionCode, ...publicData } = item;
      return publicData;
    });

    let attempts = 0;
    const maxAttempts = 2;

    while (savedChallenges.length < 2 && attempts < maxAttempts) {
      attempts++;
      logger.info(
        { problemId: problem.id, concept, attempt: attempts },
        '[ProblemsService] Generating fresh similar challenges via Grok'
      );

      try {
        const generatedChallenges = await grokService.generateTwoSimilarChallenges({
          problemTitle: problem.title,
          problemDescription: problem.description,
          concept: typeof concept === 'string' ? concept : 'General',
          language: promptLang,
          constraints: problem.constraints || [],
        });

        for (const generated of generatedChallenges) {
          if (savedChallenges.length >= 2) break;

          const isValid = await validatePracticeChallenge(generated, normLang);
          if (!isValid) {
            logger.warn(
              { title: generated.title },
              '[ProblemsService] Generated challenge failed validation; discarding'
            );
            continue;
          }

          const saved = await (prisma as any).practiceProblem.create({
            data: {
              problemId: problem.id,
              userId: userId,
              title: generated.title,
              description: generated.description,
              inputFormat: generated.inputFormat,
              outputFormat: generated.outputFormat,
              constraints: generated.constraints || [],
              exampleInput: generated.exampleInput,
              exampleOutput: generated.exampleOutput,
              exampleExplanation: generated.exampleExplanation || '',
              difficulty: 'Easy',
              concept: generated.concept || (typeof concept === 'string' ? concept : 'General'),
              language: normLang,
              starterCode: generated.starterCode || '',
              solutionCode: generated.solutionCode || '',
              visibleTestCases: generated.visibleTestCases,
              hiddenTestCases: generated.hiddenTestCases,
            },
          });

          const { hiddenTestCases, solutionCode, ...publicData } = saved;
          savedChallenges.push(publicData);
        }
      } catch (err: any) {
        logger.error({ error: err?.message || err }, '[ProblemsService] Error during practice challenge generation');
      }
    }

    if (savedChallenges.length === 0) {
      throw new BadRequestError('Could not generate verified practice challenges. Please try again.');
    }

    console.log(`[ProblemsService] Saved generated challenges for problem "${problem.title}" (${problem.id}), user: ${userId}, count: ${savedChallenges.length}`);
    logger.info(
      { problemId: problem.id, userId, count: savedChallenges.length },
      'Saved generated challenges'
    );

    return {
      challenges: savedChallenges,
      ...savedChallenges[0],
    };
  },

  async getPracticeProblemSolution(practiceProblemId: string, userId?: string) {
    const practiceProblem = await (prisma as any).practiceProblem.findUnique({
      where: { id: practiceProblemId },
    });

    if (!practiceProblem) {
      throw new NotFoundError('Practice problem not found');
    }

    if (practiceProblem.userId && userId && practiceProblem.userId !== userId) {
      throw new ForbiddenError('You do not have access to this practice problem');
    }

    return { solutionCode: practiceProblem.solutionCode };
  },

  async submitPracticeSolution(practiceProblemId: string, userCode: string, language: string, userId?: string) {
    const practiceProblem = await (prisma as any).practiceProblem.findUnique({
      where: { id: practiceProblemId },
    });

    if (!practiceProblem) {
      throw new NotFoundError('Practice problem not found');
    }

    if (practiceProblem.userId && userId && practiceProblem.userId !== userId) {
      throw new ForbiddenError('You do not have access to this practice problem');
    }

    const execLang = normalizeExecutionLanguage(language || practiceProblem.language);
    const visibleTests = (practiceProblem.visibleTestCases as any[]) || [];
    const hiddenTests = (practiceProblem.hiddenTestCases as any[]) || [];
    const allTests = [...visibleTests, ...hiddenTests];

    const testResults: any[] = [];
    let passedAll = true;

    for (let i = 0; i < allTests.length; i++) {
      const test = allTests[i];
      const isHidden = i >= visibleTests.length;

      try {
        const execResult = await executionService.run({
          language: execLang,
          code: userCode,
          input: test.input,
        });

        const actualOutput = (execResult.output || '').trim();
        const expectedOutput = (test.output || '').trim();
        const hasCompileOrRuntimeError = !!execResult.compileError || (!actualOutput && !!execResult.stderr);
        const passed = !hasCompileOrRuntimeError && normalizeOutput(actualOutput) === normalizeOutput(expectedOutput);

        if (!passed) {
          passedAll = false;
        }

        testResults.push({
          index: i + 1,
          isHidden,
          passed,
          input: isHidden ? undefined : test.input,
          expected: isHidden ? undefined : test.output,
          actual: isHidden ? undefined : actualOutput,
          compileError: isHidden ? undefined : execResult.compileError,
          stderr: isHidden ? undefined : execResult.stderr,
        });
      } catch (err: any) {
        passedAll = false;
        testResults.push({
          index: i + 1,
          isHidden,
          passed: false,
          input: isHidden ? undefined : test.input,
          expected: isHidden ? undefined : test.output,
          actual: isHidden ? undefined : 'Execution Error',
          stderr: isHidden ? undefined : err.message,
        });
      }
    }

    // Build factual test results summary for Grok AI feedback
    const testResultsSummary = testResults
      .map((r, idx) => {
        const rawTest = allTests[idx];
        if (r.passed) {
          return `Test ${r.index} (${r.isHidden ? 'Hidden' : 'Visible'}): PASSED.`;
        }
        if (r.compileError) {
          return `Test ${r.index} (${r.isHidden ? 'Hidden' : 'Visible'}): FAILED with compilation error: ${r.compileError}`;
        }
        if (r.stderr) {
          return `Test ${r.index} (${r.isHidden ? 'Hidden' : 'Visible'}): FAILED with runtime error: ${r.stderr}`;
        }
        return `Test ${r.index} (${r.isHidden ? 'Hidden' : 'Visible'}): FAILED. Input: "${rawTest.input}". Expected: "${rawTest.output}". Actual output: "${r.actual}".`;
      })
      .join('\n');

    const feedback = await grokService.generateChallengeFeedback({
      challengeTitle: practiceProblem.title,
      challengeDescription: practiceProblem.description,
      userCode,
      language: execLang,
      testResultsSummary,
      passedAll,
    });

    if (userId && practiceProblem.problemId) {
      try {
        await prisma.learningActivity.create({
          data: {
            userId,
            problemId: practiceProblem.problemId,
            activityType: 'CHALLENGE_COMPLETED',
            activityLevel: 3,
            metadata: {
              practiceProblemId,
              passed: passedAll,
              language: execLang,
            },
          },
        });

        await prisma.vaultProgress.upsert({
          where: {
            uq_progress_user_problem: {
              userId,
              problemId: practiceProblem.problemId,
            },
          },
          update: {
            activeRevisionCount: { increment: 1 },
            lastActiveRevisionAt: new Date(),
          },
          create: {
            userId,
            problemId: practiceProblem.problemId,
            activeRevisionCount: 1,
            lastActiveRevisionAt: new Date(),
          },
        });
      } catch (err: any) {
        logger.warn({ error: err?.message }, 'Failed to log challenge activity');
      }

      // Invalidate stale study plan cache
      await learningRepository.clearStudyPlanCache(userId);
    }

    return {
      passed: passedAll,
      testResults,
      feedback,
    };
  },

  async getOrCreateRememberingQuiz(
    problemIdOrSlug: string,
    difficulty: string,
    userId: string,
    options?: { isNewTest?: boolean; testNumber?: number; excludeQuestions?: string[] }
  ) {
    const problem = await problemsRepository.findProblemByIdOrSlug(problemIdOrSlug, userId);
    if (!problem) {
      throw new NotFoundError('Problem not found');
    }

    const normDifficulty = ['Easy', 'Moderate', 'Hard'].includes(difficulty) ? difficulty : 'Moderate';

    // 1. Check DB cache (only if not requesting a brand new test)
    if (!options?.isNewTest) {
      try {
        const rows: any = await prisma.$queryRaw`
          SELECT id, problem_id as "problemId", difficulty, questions, created_at as "createdAt"
          FROM remembering_quizzes
          WHERE problem_id = ${problem.id}::uuid AND difficulty = ${normDifficulty}
          LIMIT 1;
        `;

        if (rows && rows.length > 0) {
          const rawQuestions = rows[0].questions;
          const parsedQuestions = typeof rawQuestions === 'string' ? JSON.parse(rawQuestions) : rawQuestions;
          if (Array.isArray(parsedQuestions) && parsedQuestions.length === 15) {
            const safeQuestions = parsedQuestions.map((q: any) => ({
              id: q.id,
              question: q.question,
              options: q.options,
            }));

            return {
              quizId: rows[0].id,
              difficulty: rows[0].difficulty,
              questions: safeQuestions,
            };
          }
        }
      } catch (e: any) {
        logger.warn({ error: e?.message }, 'Failed to read remembering quiz cache, will regenerate');
      }
    }

    // 2. Generate fresh quiz via Grok (gather any past questions to exclude so 100% unique)
    const excludeSet = new Set<string>(options?.excludeQuestions || []);
    try {
      const pastQuizzes: any = await prisma.$queryRaw`
        SELECT questions FROM remembering_quizzes WHERE problem_id = ${problem.id}::uuid;
      `;
      if (pastQuizzes && pastQuizzes.length > 0) {
        for (const row of pastQuizzes) {
          const qs = typeof row.questions === 'string' ? JSON.parse(row.questions) : row.questions;
          if (Array.isArray(qs)) {
            for (const q of qs) {
              if (q?.question) excludeSet.add(q.question);
            }
          }
        }
      }
    } catch (e: any) {
      logger.warn({ error: e?.message }, 'Failed to fetch previous quiz questions for exclusion');
    }

    const concept = problem.tags?.map((t: any) => t?.tag?.name || t?.name || t).filter(Boolean).join(', ') || 'Data Structures & Algorithms';

    const questions = await grokService.generateRememberingQuiz({
      problemTitle: problem.title,
      problemDescription: problem.description,
      concept,
      difficulty: normDifficulty as 'Easy' | 'Moderate' | 'Hard',
      testNumber: options?.testNumber,
      excludeQuestions: Array.from(excludeSet),
    });

    // 3. Save to DB cache
    let quizId: string;
    if (options?.isNewTest) {
      const diffKey = options.testNumber ? `${normDifficulty}#test${options.testNumber}` : `${normDifficulty}#${Date.now()}`;
      const inserted: any = await prisma.$queryRaw`
        INSERT INTO remembering_quizzes (id, problem_id, difficulty, questions)
        VALUES (gen_random_uuid(), ${problem.id}::uuid, ${diffKey}, ${JSON.stringify(questions)}::jsonb)
        RETURNING id, difficulty;
      `;
      quizId = inserted[0]?.id;
    } else {
      const inserted: any = await prisma.$queryRaw`
        INSERT INTO remembering_quizzes (id, problem_id, difficulty, questions)
        VALUES (gen_random_uuid(), ${problem.id}::uuid, ${normDifficulty}, ${JSON.stringify(questions)}::jsonb)
        ON CONFLICT (problem_id, difficulty) DO UPDATE
        SET questions = ${JSON.stringify(questions)}::jsonb, created_at = NOW()
        RETURNING id, difficulty;
      `;
      quizId = inserted[0]?.id;
    }

    const safeQuestions = questions.map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
    }));

    return {
      quizId,
      difficulty: normDifficulty,
      questions: safeQuestions,
    };
  },

  async submitRememberingQuiz(
    problemIdOrSlug: string,
    quizId: string,
    answers: number[],
    durationSeconds: number,
    userId: string,
  ) {
    const problem = await problemsRepository.findProblemByIdOrSlug(problemIdOrSlug, userId);
    if (!problem) {
      throw new NotFoundError('Problem not found');
    }

    const rows: any = await prisma.$queryRaw`
      SELECT id, problem_id as "problemId", difficulty, questions
      FROM remembering_quizzes
      WHERE id = ${quizId}::uuid
      LIMIT 1;
    `;

    if (!rows || rows.length === 0) {
      throw new NotFoundError('Remembering quiz not found');
    }

    const rawQuestions = rows[0].questions;
    const questions = typeof rawQuestions === 'string' ? JSON.parse(rawQuestions) : rawQuestions;

    let correctCount = 0;
    const reviewQuestions = questions.map((q: any, idx: number) => {
      const userAnswer = typeof answers?.[idx] === 'number' ? answers[idx] : -1;
      const isCorrect = userAnswer === q.correctAnswer;
      if (isCorrect) correctCount++;
      return {
        id: q.id,
        question: q.question,
        options: q.options,
        userAnswer,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = questions.length;
    const score = Math.round((correctCount / totalQuestions) * 100);
    const passed = score > 75; // Pass threshold: strictly > 75 (75 = Fail, 76+ = Pass)

    // Save attempt in remembering_attempts table
    try {
      await prisma.rememberingAttempt.create({
        data: {
          userId,
          problemId: problem.id,
          code: `Active Recall Quiz: ${score}% (${correctCount}/${totalQuestions} correct)`,
          language: VaultLanguage.python,
          durationSeconds: durationSeconds || 0,
          result: passed ? 'Passed' : 'Failed',
          output: `Score: ${score}/100`,
          expectedOutput: 'Passing threshold: >75%',
          completedAt: new Date(),
        },
      });

      // Log Level 3 Active Revision activity
      await prisma.learningActivity.create({
        data: {
          userId,
          problemId: problem.id,
          activityType: 'REMEMBERING_TEST_COMPLETED',
          activityLevel: 3,
          metadata: {
            quizId,
            score,
            passed,
            correctCount,
            totalQuestions,
            durationSeconds,
          },
        },
      });

      await prisma.vaultProgress.upsert({
        where: {
          uq_progress_user_problem: {
            userId,
            problemId: problem.id,
          },
        },
        update: {
          activeRevisionCount: { increment: 1 },
          lastActiveRevisionAt: new Date(),
        },
        create: {
          userId,
          problemId: problem.id,
          activeRevisionCount: 1,
          lastActiveRevisionAt: new Date(),
        },
      });
    } catch (e: any) {
      logger.warn({ error: e?.message }, 'Failed to record remembering quiz attempt and learning activity');
    }

    // If passed, mark vault progress
    if (passed) {
      try {
        await problemsRepository.saveProgress(userId, problem.id, {
          rememberingTest: true,
          testDurationSeconds: durationSeconds || 0,
          testCompletedAt: new Date(),
          status: ProblemStatus.Solved,
        });
      } catch (e: any) {
        logger.warn({ error: e?.message }, 'Failed to update vault progress for remembering quiz');
      }
    }

    // Invalidate stale study plan cache so fresh test results immediately reach recommendations
    await learningRepository.clearStudyPlanCache(userId);

    return {
      quizId,
      difficulty: rows[0].difficulty.split('#')[0],
      score,
      correctCount,
      totalQuestions,
      passed,
      questions: reviewQuestions,
    };
  },
};
