import { prisma } from '../../utils/prisma.js';
import type {
  Problem,
  UserSolution,
  Note,
  VaultProgress,
  RememberingAttempt,
  ProblemImport,
} from '../../generated/prisma/client.js';
import {
  NoteType,
  Difficulty,
  VaultLanguage,
  ProblemStatus,
  CodeLanguage,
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
import { NotFoundError, ForbiddenError } from '../../utils/errors.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(str: string): boolean {
  return UUID_REGEX.test(str);
}

export const problemsRepository = {
  async listProblems(userId: string) {
    return prisma.problem.findMany({
      where: {
        OR: [
          { userId },
          { solutions: { some: { userId } } },
          { progress: { some: { userId } } },
          { flashcards: { some: { userId } } },
        ],
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  },

  async findProblemByIdOrSlug(idOrSlug: string, userId: string): Promise<any | null> {
    let targetProblemId = idOrSlug;

    if (isUuid(idOrSlug)) {
      const solution = await prisma.userSolution.findFirst({
        where: { id: idOrSlug, userId },
      });
      if (solution) {
        targetProblemId = solution.problemId;
      }
    }

    const whereClause: any = isUuid(targetProblemId)
      ? { id: targetProblemId }
      : { slug: targetProblemId };

    return prisma.problem.findFirst({
      where: {
        ...whereClause,
        OR: [
          { userId: null },
          { userId },
          { solutions: { some: { userId } } },
        ],
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });
  },

  async resolveProblemId(idOrSlug: string, userId: string): Promise<string> {
    const problem = await this.findProblemByIdOrSlug(idOrSlug, userId);
    if (!problem) {
      throw new NotFoundError(`Problem not found for identifier: ${idOrSlug}`);
    }
    return problem.id;
  },

  async createProblem(data: CreateProblemDTO & { userId?: string | null }) {
    const { tags = [], relatedProblemIds = [], ...rest } = data;
    const uniqueTags = Array.from(new Set(tags));

    return prisma.problem.create({
      data: {
        ...rest,
        userId: rest.userId ?? null,
        acceptanceRate: rest.acceptanceRate ? rest.acceptanceRate : 50.0,
        tags: {
          create: uniqueTags.map((tagName) => ({
            tag: {
              connectOrCreate: {
                where: { name: tagName },
                create: { name: tagName },
              },
            },
          })),
        },
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });
  },

  async updateProblem(idOrSlug: string, userId: string, data: UpdateProblemDTO) {
    const { tags, relatedProblemIds, ...rest } = data;
    const problemId = await this.resolveProblemId(idOrSlug, userId);

    const existing = await prisma.problem.findUnique({ where: { id: problemId } });
    if (!existing) {
      throw new NotFoundError(`Problem not found for identifier: ${idOrSlug}`);
    }
    if (existing.userId !== userId) {
      throw new ForbiddenError('You do not have permission to modify this problem.');
    }

    const updateData: any = { ...rest };

    if (tags) {
      // Disconnect existing tags
      await prisma.problemTag.deleteMany({
        where: { problemId },
      });

      // Connect/Create new tags
      updateData.tags = {
        create: tags.map((tagName) => ({
          tag: {
            connectOrCreate: {
              where: { name: tagName },
              create: { name: tagName },
            },
          },
        })),
      };
    }

    return prisma.problem.update({
      where: { id: problemId },
      data: updateData,
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });
  },

  async findNote(userId: string, idOrSlug: string, type: NoteType): Promise<Note | null> {
    const problemId = await this.resolveProblemId(idOrSlug, userId);
    return prisma.note.findFirst({
      where: { userId, problemId, type },
    });
  },

  async listNotesForProblem(userId: string, idOrSlug: string): Promise<Note[]> {
    const problemId = await this.resolveProblemId(idOrSlug, userId);
    return prisma.note.findMany({
      where: { userId, problemId },
      orderBy: { updatedAt: 'desc' },
    });
  },

  async saveNote(userId: string, idOrSlug: string, type: NoteType, body: string): Promise<Note> {
    const problemId = await this.resolveProblemId(idOrSlug, userId);
    const existing = await prisma.note.findFirst({
      where: { userId, problemId, type },
    });

    if (existing) {
      return prisma.note.update({
        where: { id: existing.id },
        data: { body, updatedAt: new Date() },
      });
    }

    return prisma.note.create({
      data: {
        userId,
        problemId,
        type,
        body,
      },
    });
  },

  async findProgress(userId: string, idOrSlug: string): Promise<VaultProgress | null> {
    const problemId = await this.resolveProblemId(idOrSlug, userId);
    return prisma.vaultProgress.findFirst({
      where: { userId, problemId },
    });
  },

  async saveProgress(userId: string, idOrSlug: string, data: UpdateProgressDTO): Promise<VaultProgress> {
    const problemId = await this.resolveProblemId(idOrSlug, userId);
    const existing = await prisma.vaultProgress.findFirst({
      where: { userId, problemId },
    });

    const now = new Date();
    const testCompletedAt = data.testCompletedAt ? new Date(data.testCompletedAt) : undefined;

    if (existing) {
      return prisma.vaultProgress.update({
        where: { id: existing.id },
        data: {
          ...data,
          testCompletedAt,
          updatedAt: now,
        },
      });
    }

    return prisma.vaultProgress.create({
      data: {
        userId,
        problemId,
        status: data.status || ProblemStatus.Not_Started,
        language: data.language || VaultLanguage.cpp,
        problemReview: data.problemReview || false,
        logicReview: data.logicReview || false,
        rememberingTest: data.rememberingTest || false,
        notesAdded: data.notesAdded || false,
        testDraftCode: data.testDraftCode,
        testDurationSeconds: data.testDurationSeconds,
        testCompletedAt,
      },
    });
  },

  async saveAttempt(userId: string, idOrSlug: string, data: SaveAttemptDTO): Promise<RememberingAttempt> {
    const problemId = await this.resolveProblemId(idOrSlug, userId);
    return prisma.rememberingAttempt.create({
      data: {
        userId,
        problemId,
        code: data.code,
        language: data.language,
        durationSeconds: data.durationSeconds,
        completedAt: data.completedAt ? new Date(data.completedAt) : new Date(),
      },
    });
  },

  async findLatestSolution(userId: string, idOrSlug: string): Promise<UserSolution | null> {
    const problemId = await this.resolveProblemId(idOrSlug, userId);
    return prisma.userSolution.findFirst({
      where: { userId, problemId },
      orderBy: { submissionDate: 'desc' },
    });
  },

  async saveSolution(userId: string, idOrSlug: string, data: SaveSolutionDTO): Promise<UserSolution> {
    const problemId = await this.resolveProblemId(idOrSlug, userId);
    const submissionDate = data.submissionDate ? new Date(data.submissionDate) : new Date();

    return prisma.userSolution.create({
      data: {
        userId,
        problemId,
        sourceCode: data.sourceCode,
        language: data.language,
        submissionDate,
        importedFromLeetcode: data.importedFromLeetcode || false,
      },
    });
  },

  async createImportLog(userId: string, data: ProblemImportDTO): Promise<ProblemImport> {
    return prisma.problemImport.create({
      data: {
        userId,
        url: data.url,
        slug: data.slug,
        title: data.title,
        language: data.language,
        code: data.code,
        notes: data.notes,
        tags: data.tags || [],
        difficulty: data.difficulty,
        status: data.status || ImportStatus.Imported,
      },
    });
  },

  async findImportBySlug(userId: string, slug: string): Promise<ProblemImport | null> {
    return prisma.problemImport.findFirst({
      where: { userId, slug },
      orderBy: { importedAt: 'desc' },
    });
  },
};
