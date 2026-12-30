import { prisma } from '../../utils/prisma.js';
import { logger } from '../../utils/logger.js';
import { BadRequestError, NotFoundError, ForbiddenError, ServiceUnavailableError } from '../../utils/errors.js';
import { AiService } from '../ai/ai.service.js';
import { learningRepository } from '../learning/learning.repository.js';
import type {
  FlashcardCategory,
  CodeSnippets,
  RawFlashcardAiItem,
  FlashcardItemDTO,
  DeckProblemDTO,
  FlashcardDeckDTO,
  RecordReviewPayload,
} from './flashcards.types.js';
import { VALID_FLASHCARD_CATEGORIES } from './flashcards.types.js';

import {
  detectProblemPattern,
  PATTERN_TO_DECK,
  type ProblemSemanticInput,
} from '../problems/patternDetector.js';

export const STANDARD_DECKS = [
  { id: 'arrays', name: 'Arrays', iconName: 'database' },
  { id: 'strings', name: 'Strings', iconName: 'type' },
  { id: 'hashmap', name: 'HashMap', iconName: 'hash' },
  { id: 'linked-lists', name: 'Linked Lists', iconName: 'git-commit' },
  { id: 'stacks-queues', name: 'Stacks & Queues', iconName: 'square-stack' },
  { id: 'trees', name: 'Trees', iconName: 'trees' },
  { id: 'graphs', name: 'Graphs', iconName: 'network' },
  { id: 'dynamic-programming', name: 'Dynamic Programming', iconName: 'layers' },
  { id: 'two-pointers', name: 'Two Pointers', iconName: 'compass' },
  { id: 'binary-search', name: 'Binary Search', iconName: 'search' },
  { id: 'greedy', name: 'Greedy', iconName: 'shuffle' },
  { id: 'backtracking', name: 'Backtracking', iconName: 'git-merge' },
];

const STOP_WORDS = new Set([
  'what', 'is', 'the', 'of', 'a', 'an', 'how', 'to', 'in', 'this', 'here',
  'does', 'do', 'we', 'why', 'can', 'you', 'for', 'and', 'or', 'with',
  'that', 'it', 'on', 'at', 'by', 'from', 'as', 'be', 'are', 'was', 'were',
]);

export class FlashcardsService {
  private aiService = new AiService();
  private pendingInitialGenerations = new Map<string, Promise<FlashcardItemDTO[]>>();
  private pendingAddGenerations = new Map<
    string,
    Promise<{ cards: FlashcardItemDTO[]; totalCards: number; addedCount: number }>
  >();

  /**
   * Ensures the 12 standard topic decks exist in the database using a single read + batch insert.
   */
  async ensureDefaultDecks(): Promise<void> {
    const existing = await prisma.flashcardDeck.findMany({
      where: { id: { in: STANDARD_DECKS.map((d) => d.id) } },
      select: { id: true },
    });
    const existingIds = new Set(existing.map((d) => d.id));
    const missingDecks = STANDARD_DECKS.filter((d) => !existingIds.has(d.id));

    if (missingDecks.length > 0) {
      await prisma.flashcardDeck.createMany({
        data: missingDecks,
        skipDuplicates: true,
      });
    }
  }

  /**
   * Resolves a problem's matching deck IDs using multi-signal pattern detection.
   * Ensures that primary algorithmic/data-structure pattern takes precedence over container tags (e.g. Array).
   */
  matchDecksForProblem(tags: string[], pattern?: string, context?: ProblemSemanticInput): string[] {
    const detected = detectProblemPattern({
      tags,
      intelligence: pattern ? { coreIdeaPattern: pattern } : undefined,
      ...context,
    });

    const matched = new Set<string>();

    // 1. Primary detected pattern deck ALWAYS comes first
    if (detected.matchingDeckId) {
      matched.add(detected.matchingDeckId);
    }

    // 2. Secondary detected pattern decks follow
    for (const sec of detected.secondaryPatterns) {
      const secDeck = PATTERN_TO_DECK[sec];
      if (secDeck) matched.add(secDeck);
    }

    // 3. Any additional tags provide secondary deck mappings without displacing primary
    const lowerTags = tags.map((t) => t.toLowerCase());
    for (const tag of lowerTags) {
      if (tag.includes('linked list')) matched.add('linked-lists');
      if (tag.includes('tree') || tag.includes('trie') || tag.includes('bst')) matched.add('trees');
      if (tag.includes('graph')) matched.add('graphs');
      if (tag.includes('binary search')) matched.add('binary-search');
      if (tag.includes('two pointers') || tag.includes('sliding window')) matched.add('two-pointers');
      if (tag.includes('stack') || tag.includes('queue')) matched.add('stacks-queues');
      if (tag.includes('hash') || tag.includes('map')) matched.add('hashmap');
      if (tag.includes('dynamic programming') || tag === 'dp') matched.add('dynamic-programming');
      if (tag.includes('greedy')) matched.add('greedy');
      if (tag.includes('backtracking')) matched.add('backtracking');
      if (tag.includes('string')) matched.add('strings');
      if (tag.includes('array')) matched.add('arrays');
    }

    if (matched.size === 0) {
      matched.add('arrays'); // Default fallback
    }

    return Array.from(matched);
  }

  /**
   * Retrieves all flashcard decks with aggregated problems and cards count.
   */
  async getDecks(userId: string): Promise<FlashcardDeckDTO[]> {
    await this.ensureDefaultDecks();

    const problems = await prisma.problem.findMany({
      where: {
        OR: [
          { userId },
          { solutions: { some: { userId } } },
          { progress: { some: { userId } } },
          { flashcards: { some: { userId } } },
        ],
      },
      include: {
        tags: { include: { tag: true } },
        intelligence: true,
        flashcards: {
          where: { userId },
          select: { id: true },
        },
      },
      orderBy: { title: 'asc' },
    });

    const decks = await prisma.flashcardDeck.findMany({
      orderBy: { name: 'asc' },
    });

    const result: FlashcardDeckDTO[] = decks.map((deck) => {
      const matchingProblems: DeckProblemDTO[] = [];

      for (const p of problems) {
        const tags = p.tags.map((t) => t.tag.name);
        const deckMatches = this.matchDecksForProblem(tags, p.intelligence?.coreIdeaPattern, {
          title: p.title,
          slug: p.slug,
          tags,
          description: p.description,
          constraints: p.constraints,
          intelligence: p.intelligence,
        });

        if (deckMatches.includes(deck.id)) {
          matchingProblems.push({
            id: p.slug || p.id,
            title: p.title,
            slug: p.slug,
            difficulty: String(p.difficulty),
            cardCount: p.flashcards.length,
            flashcards: [],
          });
        }
      }

      const totalCards = matchingProblems.reduce((sum, prob) => sum + prob.cardCount, 0);

      return {
        id: deck.id,
        name: deck.name,
        iconName: deck.iconName,
        problems: matchingProblems,
        totalCards,
      };
    });

    return result;
  }

  /**
   * Retrieves a specific deck by ID with all its problems.
   */
  async getDeck(userId: string, deckId: string): Promise<FlashcardDeckDTO> {
    await this.ensureDefaultDecks();

    const deck = await prisma.flashcardDeck.findUnique({
      where: { id: deckId },
    });

    if (!deck) {
      throw new NotFoundError(`Flashcard deck "${deckId}" not found`);
    }

    const allDecks = await this.getDecks(userId);
    const found = allDecks.find((d) => d.id === deckId);
    if (!found) {
      throw new NotFoundError(`Flashcard deck "${deckId}" not found`);
    }
    return found;
  }

  /**
   * Finds a problem in the database by ID or Slug.
   */
  async resolveProblem(problemIdOrSlug: string, userId: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      problemIdOrSlug
    );

    const problem = await prisma.problem.findFirst({
      where: isUuid
        ? {
            id: problemIdOrSlug,
            OR: [{ userId: null }, { userId }, { solutions: { some: { userId } } }],
          }
        : {
            slug: problemIdOrSlug,
            OR: [{ userId: null }, { userId }, { solutions: { some: { userId } } }],
          },
      include: {
        tags: { include: { tag: true } },
        intelligence: true,
        solutions: {
          where: { userId },
          orderBy: { submissionDate: 'desc' },
          take: 1,
        },
      },
    });

    if (!problem) {
      throw new NotFoundError(`Problem "${problemIdOrSlug}" not found`);
    }

    return problem;
  }

  /**
   * Fetches flashcards for a specific problem.
   * If cards already exist in the database, returns them directly (NO regeneration).
   * If 0 cards exist, generates the initial exact card set (default 25), saves it to PostgreSQL, and returns it.
   */
  async getProblemCards(
    userId: string,
    problemIdOrSlug: string,
    deckId?: string,
    targetCount: number = 25
  ): Promise<{ problem: { id: string; title: string; slug: string; difficulty: string }; deck: { id: string; name: string }; cards: FlashcardItemDTO[]; totalCards: number }> {
    const normalizedTarget = Math.min(25, Math.max(1, Math.floor(targetCount)));
    const problem = await this.resolveProblem(problemIdOrSlug, userId);
    const tags = problem.tags.map((t) => t.tag.name);
    const problemContext: ProblemSemanticInput = {
      title: problem.title,
      slug: problem.slug,
      tags,
      description: problem.description,
      constraints: problem.constraints,
      intelligence: problem.intelligence,
      userSolution: problem.solutions?.[0]?.sourceCode,
    };
    const matchedDecks = this.matchDecksForProblem(tags, problem.intelligence?.coreIdeaPattern, problemContext);
    const activeDeckId = deckId && matchedDecks.includes(deckId) ? deckId : matchedDecks[0] || 'arrays';

    const existingCards = await prisma.flashcard.findMany({
      where: {
        problemId: problem.id,
        userId,
      },
      orderBy: { createdAt: 'asc' },
    });

    // If cards already exist in DB: load and return without regenerating!
    if (existingCards.length > 0) {
      logger.info(
        { userId, problemId: problem.id, count: existingCards.length },
        '[Flashcards] Loading existing cards from PostgreSQL'
      );

      const deck = await prisma.flashcardDeck.findUnique({ where: { id: activeDeckId } });

      return {
        problem: {
          id: problem.id,
          title: problem.title,
          slug: problem.slug,
          difficulty: String(problem.difficulty),
        },
        deck: {
          id: activeDeckId,
          name: deck?.name || 'Topic',
        },
        cards: existingCards.map((c) => this.mapCardToDTO(c)),
        totalCards: existingCards.length,
      };
    }

    // Coalesce concurrent initial-generation requests for the same (userId, problemId)
    const inflightKey = `${userId}:${problem.id}`;
    let generationPromise = this.pendingInitialGenerations.get(inflightKey);
    if (!generationPromise) {
      logger.info(
        { userId, problemId: problem.id, slug: problem.slug, targetCount: normalizedTarget },
        '[Flashcards] No cards found in PostgreSQL. Generating initial flashcards...'
      );
      generationPromise = this.generateCardsBatch(userId, problem, activeDeckId, 0, normalizedTarget).finally(() => {
        this.pendingInitialGenerations.delete(inflightKey);
      });
      this.pendingInitialGenerations.set(inflightKey, generationPromise);
    }

    const generated = await generationPromise;
    const deck = await prisma.flashcardDeck.findUnique({ where: { id: activeDeckId } });

    return {
      problem: {
        id: problem.id,
        title: problem.title,
        slug: problem.slug,
        difficulty: String(problem.difficulty),
      },
      deck: {
        id: activeDeckId,
        name: deck?.name || 'Topic',
      },
      cards: generated,
      totalCards: generated.length,
    };
  }

  /**
   * "Add More Cards" action: Generates +N (default 25) new cards up to 100 max.
   * Existing cards are NEVER replaced.
   */
  async addMoreCards(
    userId: string,
    problemIdOrSlug: string,
    requestedCount: number = 25
  ): Promise<{ cards: FlashcardItemDTO[]; totalCards: number; addedCount: number }> {
    const normalizedRequested = Math.min(25, Math.max(1, Math.floor(requestedCount)));
    const problem = await this.resolveProblem(problemIdOrSlug, userId);

    const inflightKey = `${userId}:${problem.id}`;
    const existingInflight = this.pendingAddGenerations.get(inflightKey);
    if (existingInflight) {
      return existingInflight;
    }

    const runAdd = async () => {
      const existingCards = await prisma.flashcard.findMany({
        where: {
          problemId: problem.id,
          userId,
        },
        orderBy: { createdAt: 'asc' },
      });

      const currentCount = existingCards.length;

      if (currentCount >= 100) {
        throw new BadRequestError('Maximum limit of 100 cards reached for this problem. No more cards can be added.');
      }

      const batchTarget = Math.min(normalizedRequested, 100 - currentCount);

      const tags = problem.tags.map((t) => t.tag.name);
      const problemContext: ProblemSemanticInput = {
        title: problem.title,
        slug: problem.slug,
        tags,
        description: problem.description,
        constraints: problem.constraints,
        intelligence: problem.intelligence,
        userSolution: problem.solutions?.[0]?.sourceCode,
      };
      const matchedDecks = this.matchDecksForProblem(tags, problem.intelligence?.coreIdeaPattern, problemContext);
      const activeDeckId = matchedDecks[0] || 'arrays';

      const existingQuestions = existingCards.map((c) => c.question);

      logger.info(
        { userId, problemId: problem.id, currentCount, targetBatch: batchTarget },
        '[Flashcards] Adding more cards...'
      );

      const newCards = await this.generateCardsBatch(
        userId,
        problem,
        activeDeckId,
        currentCount,
        batchTarget,
        existingQuestions
      );

      const allCards = await prisma.flashcard.findMany({
        where: {
          problemId: problem.id,
          userId,
        },
        orderBy: { createdAt: 'asc' },
      });

      return {
        cards: allCards.map((c) => this.mapCardToDTO(c)),
        totalCards: allCards.length,
        addedCount: newCards.length,
      };
    };

    const addPromise = runAdd().finally(() => {
      this.pendingAddGenerations.delete(inflightKey);
    });
    this.pendingAddGenerations.set(inflightKey, addPromise);
    return addPromise;
  }

  /**
   * Generates a single chunk of cards from Gemini AI outside any database transaction.
   */
  private async requestAiCardChunk(
    problem: any,
    batchNumber: number,
    requestCount: number,
    excludeQuestions: string[],
    chunkFocusDirective?: string
  ): Promise<RawFlashcardAiItem[]> {
    const prompt = this.buildAiPrompt(
      problem,
      batchNumber,
      requestCount,
      excludeQuestions,
      chunkFocusDirective
    );

    const parsed = await this.aiService.generateJson<{ cards?: RawFlashcardAiItem[] }>(
      prompt,
      undefined,
      { timeoutMs: 20000, totalBudgetMs: 45000 }
    );

    if (!parsed || !Array.isArray(parsed.cards)) {
      throw new Error('AI response did not contain a valid "cards" array');
    }

    return parsed.cards;
  }

  /**
   * Appends validated, non-duplicate cards into the in-memory collector up to targetCount.
   */
  private collectValidatedCards(
    rawCards: RawFlashcardAiItem[],
    problem: any,
    deckId: string,
    userId: string,
    targetCount: number,
    validCards: FlashcardItemDTO[],
    allSeenQuestions: Set<string>
  ): void {
    const fallbackCode = this.extractFallbackCode(problem);

    for (const rawCard of rawCards) {
      if (validCards.length >= targetCount) break;

      const validated = this.validateAndSanitizeCard(rawCard, problem);
      if (!validated) continue;

      const normalizedQ = this.normalizeQuestion(validated.question);
      if (!normalizedQ) continue;

      let isDuplicate = false;
      for (const seen of allSeenQuestions) {
        if (this.isDuplicateQuestion(normalizedQ, seen)) {
          isDuplicate = true;
          break;
        }
      }

      if (isDuplicate) {
        logger.info({ question: validated.question }, '[Flashcards] Duplicate question detected and discarded');
        continue;
      }

      allSeenQuestions.add(normalizedQ);

      const codeSnippets: CodeSnippets = {
        cpp: validated.code?.cpp || fallbackCode.cpp,
        python: validated.code?.python || fallbackCode.python,
        java: validated.code?.java || fallbackCode.java,
        c: validated.code?.c || fallbackCode.c,
      };

      validCards.push({
        id: '',
        deckId,
        problemId: problem.id,
        userId,
        question: validated.question,
        answer: validated.answer,
        category: validated.category,
        difficulty: validated.difficulty || 'MODERATE',
        timeComplexity: validated.timeComplexity || 'O(N)',
        spaceComplexity: validated.spaceComplexity || 'O(1)',
        code: codeSnippets,
        createdAt: new Date().toISOString(),
      });
    }
  }

  /**
   * Core AI generation and validation pipeline for a batch of targetCount cards (default 25).
   * All external AI calls execute strictly BEFORE any database transaction.
   */
  private async generateCardsBatch(
    userId: string,
    problem: any,
    deckId: string,
    existingCount: number,
    targetCount: number = 25,
    excludeQuestions: string[] = []
  ): Promise<FlashcardItemDTO[]> {
    await this.ensureDefaultDecks();

    const batchNumber = Math.floor(existingCount / 25) + 1;
    const validCards: FlashcardItemDTO[] = [];
    const allSeenQuestions = new Set<string>(excludeQuestions.map((q) => this.normalizeQuestion(q)).filter(Boolean));
    const promptExclusions = [...excludeQuestions];

    // Split larger batches into smaller, fast AI sub-requests (max ~9 cards per request)
    // with complementary focus areas to avoid Gemini timeouts and minimize duplicates.
    const chunkFocusDirectives = [
      'SUB-BATCH FOCUS: Cover CONCEPT, LOGIC, ALGORITHM_REASONING, and PARAMETER_UNDERSTANDING.',
      'SUB-BATCH FOCUS: Cover DRY_RUN, CODE_UNDERSTANDING, INPUT_OUTPUT, and COMPLEXITY.',
      'SUB-BATCH FOCUS: Cover EDGE_CASES, PATTERN_RECOGNITION, MISTAKE_PREVENTION, and ALTERNATIVE_REASONING.',
    ];

    const chunkPlan: Array<{ count: number; directive?: string }> = [];
    if (targetCount <= 8) {
      chunkPlan.push({ count: Math.min(10, targetCount + 1) });
    } else if (targetCount <= 16) {
      const half = Math.ceil(targetCount / 2) + 1;
      chunkPlan.push({ count: half, directive: chunkFocusDirectives[0] });
      chunkPlan.push({ count: half, directive: chunkFocusDirectives[1] });
    } else {
      chunkPlan.push({ count: 9, directive: chunkFocusDirectives[0] });
      chunkPlan.push({ count: 9, directive: chunkFocusDirectives[1] });
      chunkPlan.push({ count: Math.max(9, targetCount - 16), directive: chunkFocusDirectives[2] });
    }

    // Run planned chunks with bounded concurrency (2 at a time) outside any DB transaction
    const CONCURRENCY = 2;
    for (let i = 0; i < chunkPlan.length && validCards.length < targetCount; i += CONCURRENCY) {
      const slice = chunkPlan.slice(i, i + CONCURRENCY);
      const results = await Promise.allSettled(
        slice.map((chunk) =>
          this.requestAiCardChunk(
            problem,
            batchNumber,
            chunk.count,
            promptExclusions.slice(0, 50),
            chunk.directive
          )
        )
      );

      for (const res of results) {
        if (res.status === 'fulfilled') {
          this.collectValidatedCards(
            res.value,
            problem,
            deckId,
            userId,
            targetCount,
            validCards,
            allSeenQuestions
          );
          for (const c of validCards) {
            if (!promptExclusions.includes(c.question)) {
              promptExclusions.push(c.question);
            }
          }
        } else {
          logger.warn(
            { error: res.reason?.message || res.reason, problem: problem.title },
            '[Flashcards] Sub-batch AI chunk failed'
          );
        }
      }
    }

    // Top-up loop if validation/deduplication left fewer than targetCount cards
    let topUpAttempts = 0;
    const maxTopUpAttempts = 3;
    while (validCards.length < targetCount && topUpAttempts < maxTopUpAttempts) {
      topUpAttempts++;
      const needed = targetCount - validCards.length;
      const requestCount = Math.min(10, needed + 2);

      logger.info(
        { problem: problem.title, batchNumber, topUpAttempt: topUpAttempts, needed, requestCount },
        '[Flashcards] Requesting top-up cards from Gemini AI'
      );

      try {
        const rawCards = await this.requestAiCardChunk(
          problem,
          batchNumber,
          requestCount,
          promptExclusions.slice(-50)
        );
        this.collectValidatedCards(
          rawCards,
          problem,
          deckId,
          userId,
          targetCount,
          validCards,
          allSeenQuestions
        );
        for (const c of validCards) {
          if (!promptExclusions.includes(c.question)) {
            promptExclusions.push(c.question);
          }
        }
      } catch (err: any) {
        logger.error({ error: err?.message, topUpAttempt: topUpAttempts }, '[Flashcards] AI top-up call failed');
      }
    }

    if (validCards.length < targetCount) {
      logger.error(
        { problem: problem.title, collected: validCards.length, required: targetCount },
        '[Flashcards] Failed to collect target valid cards after retries; aborting before DB insert'
      );
      throw new ServiceUnavailableError('Unable to generate complete flashcard set right now. Please try again.');
    }

    // Slice strictly to targetCount
    const finalBatch = validCards.slice(0, targetCount);

    // Persist to PostgreSQL ONLY after all cards are generated & validated,
    // using a single batch insert inside a fast atomic transaction (no AI calls inside).
    const savedCards = await prisma.$transaction(async (tx) => {
      const existingInDb = await tx.flashcard.findMany({
        where: { problemId: problem.id, userId },
        select: { question: true },
      });

      if (existingCount === 0 && existingInDb.length >= targetCount) {
        return [];
      }

      const dbSeenQuestions = existingInDb.map((c) => this.normalizeQuestion(c.question));
      const remainingCapacity = Math.max(0, 100 - existingInDb.length);

      const toInsert = finalBatch
        .filter((card) => {
          const normQ = this.normalizeQuestion(card.question);
          return !dbSeenQuestions.some((seen) => this.isDuplicateQuestion(normQ, seen));
        })
        .slice(0, remainingCapacity);

      if (toInsert.length === 0) {
        return [];
      }

      const createdRows = await tx.flashcard.createManyAndReturn({
        data: toInsert.map((card) => ({
          deckId: card.deckId,
          problemId: card.problemId,
          userId: card.userId,
          question: card.question,
          answer: card.answer,
          category: card.category,
          difficulty: card.difficulty,
          timeComplexity: card.timeComplexity,
          spaceComplexity: card.spaceComplexity,
          codeSnippets: card.code as any,
        })),
      });

      return createdRows.map((dbCard) => this.mapCardToDTO(dbCard));
    });

    if (savedCards.length === 0 && existingCount === 0) {
      const reloaded = await prisma.flashcard.findMany({
        where: { problemId: problem.id, userId },
        orderBy: { createdAt: 'asc' },
      });
      return reloaded.map((c) => this.mapCardToDTO(c));
    }

    logger.info(
      { problem: problem.title, count: savedCards.length },
      '[Flashcards] Successfully saved cards to PostgreSQL'
    );

    return savedCards;
  }

  /**
   * Builds the comprehensive prompt for Gemini AI ensuring all important parameters are covered.
   */
  private buildAiPrompt(
    problem: any,
    batchNumber: number,
    neededCount: number,
    excludeQuestionSummaries: string[],
    chunkFocusDirective?: string
  ): string {
    const rawTags = (problem.tags || []).map((t: any) => t.tag?.name || t.tag || t);
    const tags = rawTags.join(', ');
    const intuition = problem.intelligence?.coreIdeaIntuition || '';
    const keyInsight = problem.intelligence?.coreIdeaKeyInsight || '';
    const solutionCode = problem.solutions?.[0]?.sourceCode || '';

    // Multi-signal semantic pattern detection
    const detected = detectProblemPattern({
      title: problem.title,
      slug: problem.slug,
      tags: rawTags,
      description: problem.description,
      constraints: problem.constraints,
      examples: problem.examples,
      userSolution: solutionCode,
      intelligence: problem.intelligence,
    });

    let semanticDirective = '';
    if (detected.primaryPattern === 'Linked List') {
      semanticDirective = `
CRITICAL ARCHITECTURAL DIRECTIVE FOR LINKED LIST:
- The problem inputs or examples may be formatted or serialized using array brackets (e.g. [1,2,3,4,5]), but the problem operates CONCEPTUALLY ON A LINKED LIST of ListNode objects.
- DO NOT generate generic array indexing, array sorting, or array slice questions!
- ALL questions, reasoning, edge cases, and code snippets MUST focus on Linked List mechanics:
  1. Pointer traversal (head, current, next, prev)
  2. Pointer manipulation and in-place link updates (e.g. curr->next = prev)
  3. Sentinel / dummy nodes to handle head modifications
  4. Two pointers on lists (slow & fast pointer for cycles or finding middle)
  5. Edge cases: empty list (head == null), single-node list, cycle detection, even/odd lengths
  6. Pointer invariants and memory/cleanup considerations`;
    } else if (detected.primaryPattern === 'Tree') {
      semanticDirective = `
CRITICAL ARCHITECTURAL DIRECTIVE FOR TREE:
- Input serialization may use level-order array format (e.g. [3,9,20,null,null,15,7]), but the problem operates CONCEPTUALLY ON A TREE (TreeNode).
- DO NOT generate generic array questions!
- ALL questions MUST focus on Tree concepts: recursive vs iterative traversal (inorder, preorder, postorder, BFS/queue), subtree properties, base cases (root == null, leaf nodes), and time/space complexity (O(H) recursion stack).`;
    } else if (detected.primaryPattern === 'Graph') {
      semanticDirective = `
CRITICAL ARCHITECTURAL DIRECTIVE FOR GRAPH:
- Input may be serialized as an edge list or 2D adjacency matrix, but the problem operates CONCEPTUALLY ON A GRAPH.
- ALL questions MUST focus on Graph algorithms: BFS/DFS, adjacency representation, visited sets, cycle detection, topological sorting, or connected components.`;
    } else if (detected.primaryPattern === 'Stack') {
      semanticDirective = `
CRITICAL ARCHITECTURAL DIRECTIVE FOR STACK:
- The primary mechanism is a LIFO Stack.
- ALL questions MUST test stack mechanics: push/pop invariants, monotonic stack ordering, bracket matching, top element inspection, and why a stack avoids quadratic brute force.`;
    } else if (detected.primaryPattern === 'Binary Search') {
      semanticDirective = `
CRITICAL ARCHITECTURAL DIRECTIVE FOR BINARY SEARCH:
- The primary algorithm is BINARY SEARCH (O(log N)).
- ALL questions MUST focus on: defining search space boundaries (low/high), invariant condition (low <= high vs low < high), midpoint calculation (mid = low + (high - low)/2) preventing overflow, search range reduction, and boundary conditions.`;
    } else if (detected.primaryPattern === 'Two Pointers') {
      semanticDirective = `
CRITICAL ARCHITECTURAL DIRECTIVE FOR TWO POINTERS:
- Even though an array is used as the data structure, the core algorithmic technique is TWO POINTERS.
- ALL questions MUST focus on: initial pointer positions (opposite ends vs same direction), pointer advance/retreat conditions, termination condition, and avoiding O(N^2) brute force.`;
    } else if (detected.primaryPattern === 'Sliding Window') {
      semanticDirective = `
CRITICAL ARCHITECTURAL DIRECTIVE FOR SLIDING WINDOW:
- The core algorithmic technique is SLIDING WINDOW.
- ALL questions MUST focus on: window expansion criteria, window shrinkage/contraction condition, tracking window frequency/sum state, and linear O(N) guarantees.`;
    } else if (detected.primaryPattern === 'Hash Map') {
      semanticDirective = `
CRITICAL ARCHITECTURAL DIRECTIVE FOR HASH MAP:
- The core technique is HASH MAP / HASH TABLE for O(1) expected lookups.
- ALL questions MUST focus on: key-value pair selection, complement lookup logic, one-pass vs two-pass tradeoffs, collision handling, and memory overhead.`;
    }

    let batchFocus = '';
    if (batchNumber === 1) {
      batchFocus = `
BATCH 1 FOCUS (Foundation & Core Parameters):
You must collectively cover ALL essential parameters of this problem:
1. Problem understanding & algorithm identification
2. Core algorithmic idea & why this optimal technique works
3. Required data structures & why chosen
4. Input parameters & state variables (e.g. target, current element, complement, pointers)
5. Lookup logic, insertion logic, and index handling
6. Edge cases (duplicates, negatives, empty/single elements, no-answer vs valid-answer)
7. Dry runs & intermediate step states
8. Critical code implementation lines & syntax nuances
9. Time complexity & space complexity derivations
10. Pattern recognition / when to recognize and apply this approach elsewhere`;
    } else if (batchNumber === 2) {
      batchFocus = `
BATCH 2 FOCUS (Deeper Reasoning & Edge Cases):
The user already has foundational cards. Generate NEW questions focusing on:
1. Deeper reasoning behind specific data structure tradeoffs
2. Tricky input combinations and boundary conditions
3. Step-by-step trace of intermediate states during edge-case executions
4. What happens if specific lines of code are modified or reordered
5. Invariants that must be maintained across loop iterations
6. Handling overflow, memory limits, or large input constraints`;
    } else if (batchNumber === 3) {
      batchFocus = `
BATCH 3 FOCUS (Mistake Prevention, Variations & Alternatives):
Generate NEW questions focusing on:
1. Common pitfalls, bugs, and off-by-one errors students make in this problem
2. Why naive or brute-force approaches fail or TLE on large testcases
3. Variations of this problem (e.g. if array is already sorted, if streaming data, if 3 elements)
4. Alternative algorithms or space-optimized variants
5. Interview communication: how to articulate the key insight cleanly to an interviewer`;
    } else {
      batchFocus = `
BATCH 4 FOCUS (Advanced Moderate Mastery & Structural Properties):
Generate NEW questions focusing on:
1. Mathematical or structural proofs of correctness
2. Cache friendliness, memory layout, and real-world system implications
3. Complex dry runs with adversarial test cases
4. Comparison against related LeetCode problems sharing this pattern
5. Deep code walkthrough and post-condition assertions`;
    }

    const exclusionBlock =
      excludeQuestionSummaries.length > 0
        ? `\nEXISTING QUESTIONS TO AVOID (DO NOT duplicate or rephrase any of these):\n${excludeQuestionSummaries
            .slice(0, 50)
            .map((q, i) => `${i + 1}. ${q}`)
            .join('\n')}\n`
        : '';

    return `You are an expert DSA (Data Structures and Algorithms) instructor designing production Flashcards for AlgoStack.

PROBLEM DETAILS:
- Title: ${problem.title} (${problem.slug})
- Difficulty: ${problem.difficulty}
- Tags / Topics: ${tags}
- Primary Algorithm / Pattern: ${detected.primaryPattern} (Confidence: ${Math.round(detected.confidence * 100)}%)
${detected.secondaryPatterns.length > 0 ? `- Secondary Pattern(s): ${detected.secondaryPatterns.join(', ')}` : ''}
- Pattern Detection Reason: ${detected.reason}
- Core Intuition: ${intuition}
- Key Insight: ${keyInsight}
${solutionCode ? `- Reference Solution Code:\n${solutionCode.slice(0, 1500)}` : ''}
${semanticDirective}

${batchFocus}
${chunkFocusDirective ? `\n${chunkFocusDirective}\n` : ''}
${exclusionBlock}

CRITICAL RULES:
1. QUANTITY: Generate EXACTLY ${neededCount} flashcards.
2. DIFFICULTY: MODERATE difficulty only. Focus on UNDERSTANDING > MEMORIZATION.
   - AVOID pure definition questions (e.g. DO NOT ask "What is a hash map?").
   - INSTEAD ask: "Why do we calculate target - nums[i] before checking the hash map?"
   - AVOID trivial syntax questions.
   - AVOID competitive-programming trick questions.
   - Every card must test actual comprehension of THIS SPECIFIC PROBLEM.
3. DIVERSITY & COVERAGE:
   - Do NOT create slightly different versions of the same question!
   - Every single card must cover a distinct aspect, parameter, edge-case, line of code, or dry run.
4. CATEGORIES: Each card must have one valid category from:
   ["CONCEPT", "LOGIC", "ALGORITHM_REASONING", "PARAMETER_UNDERSTANDING", "DRY_RUN", "CODE_UNDERSTANDING", "EDGE_CASES", "INPUT_OUTPUT", "COMPLEXITY", "PATTERN_RECOGNITION", "MISTAKE_PREVENTION", "ALTERNATIVE_REASONING"]
5. CODE SNIPPETS: Provide concise, focused code snippets (3-10 lines showing the key logic, without full boilerplate) for the answer in: cpp, python, java, c.
6. OUTPUT FORMAT: Output valid JSON ONLY. No markdown conversational chatter.

Strict JSON Output Schema:
{
  "cards": [
    {
      "question": "Clear, specific question testing understanding of this problem",
      "answer": "Accurate, concise, educational answer explaining the reasoning clearly",
      "category": "LOGIC",
      "difficulty": "MODERATE",
      "timeComplexity": "O(N)",
      "spaceComplexity": "O(N)",
      "code": {
        "cpp": "// Relevant concise C++ implementation or helper snippet",
        "python": "# Relevant concise Python snippet",
        "java": "// Relevant concise Java snippet",
        "c": "// Relevant concise C snippet"
      }
    }
  ]
}`;
  }

  /**
   * Validates and sanitizes a single card returned by AI.
   */
  private validateAndSanitizeCard(raw: any, problem: any): RawFlashcardAiItem | null {
    if (!raw || typeof raw !== 'object') return null;

    const question = typeof raw.question === 'string' ? raw.question.trim() : '';
    const answer = typeof raw.answer === 'string' ? raw.answer.trim() : '';

    if (!question || question.length < 10) return null;
    if (!answer || answer.length < 12) return null;

    // Normalize category
    let category = typeof raw.category === 'string' ? raw.category.toUpperCase().replace(/\s+/g, '_') : 'LOGIC';
    if (!VALID_FLASHCARD_CATEGORIES.includes(category as FlashcardCategory)) {
      category = 'LOGIC';
    }

    const timeComplexity =
      typeof raw.timeComplexity === 'string' && raw.timeComplexity.trim()
        ? raw.timeComplexity.trim()
        : 'O(N)';

    const spaceComplexity =
      typeof raw.spaceComplexity === 'string' && raw.spaceComplexity.trim()
        ? raw.spaceComplexity.trim()
        : 'O(1)';

    return {
      question,
      answer,
      category,
      difficulty: 'MODERATE',
      timeComplexity,
      spaceComplexity,
      code: raw.code || {},
    };
  }

  /**
   * Normalizes a question string for deduplication:
   * Strips punctuation, lowercases, removes stop words, and collapses spaces.
   */
  private normalizeQuestion(q: string): string {
    return q
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
      .join(' ')
      .trim();
  }

  /**
   * Checks if two questions are duplicates or near-duplicates using Jaccard word-token similarity.
   */
  private isDuplicateQuestion(normalizedA: string, normalizedB: string): boolean {
    if (normalizedA === normalizedB) return true;

    const tokensA = new Set(normalizedA.split(' '));
    const tokensB = new Set(normalizedB.split(' '));

    if (tokensA.size === 0 || tokensB.size === 0) return false;

    let intersectionCount = 0;
    for (const token of tokensA) {
      if (tokensB.has(token)) {
        intersectionCount++;
      }
    }

    const unionCount = new Set([...tokensA, ...tokensB]).size;
    const similarity = intersectionCount / unionCount;

    return similarity >= 0.65;
  }

  /**
   * Extracts fallback code snippets from problem solutions or intelligence hub.
   */
  private extractFallbackCode(problem: any): CodeSnippets {
    const raw = problem.solutions?.[0]?.sourceCode || '';
    return {
      cpp: raw || '// Implementation in C++',
      python: raw || '# Implementation in Python',
      java: raw || '// Implementation in Java',
      c: raw || '// Implementation in C',
    };
  }

  /**
   * Maps Prisma Flashcard database record to FlashcardItemDTO.
   */
  private mapCardToDTO(dbCard: any): FlashcardItemDTO {
    const code = (dbCard.codeSnippets as any) || {};
    return {
      id: dbCard.id,
      deckId: dbCard.deckId,
      problemId: dbCard.problemId || '',
      userId: dbCard.userId || null,
      question: dbCard.question,
      answer: dbCard.answer,
      category: dbCard.category || 'LOGIC',
      difficulty: dbCard.difficulty || 'MODERATE',
      timeComplexity: dbCard.timeComplexity || 'O(N)',
      spaceComplexity: dbCard.spaceComplexity || 'O(1)',
      code: {
        cpp: code.cpp || '// C++ snippet',
        python: code.python || '# Python snippet',
        java: code.java || '// Java snippet',
        c: code.c || '// C snippet',
      },
      createdAt: dbCard.createdAt ? dbCard.createdAt.toISOString() : new Date().toISOString(),
    };
  }

  /**
   * Records a user's review interaction with a flashcard.
   * Persists to `flashcard_reviews` and logs to `learning_activities`.
   */
  async recordReview(userId: string, payload: RecordReviewPayload): Promise<{ success: boolean; reviewId: string }> {
    const { cardId, problemId, isCorrect, responseTimeMs } = payload;

    if (!cardId || !problemId) {
      throw new BadRequestError('cardId and problemId are required');
    }

    // Verify card exists
    const card = await prisma.flashcard.findUnique({
      where: { id: cardId },
    });

    if (!card) {
      throw new NotFoundError('Flashcard not found');
    }

    if (card.userId && card.userId !== userId) {
      throw new ForbiddenError('You do not have access to this flashcard');
    }

    // 1. Create FlashcardReview record
    const review = await prisma.flashcardReview.create({
      data: {
        userId,
        cardId,
        problemId,
        isCorrect,
        responseTimeMs: responseTimeMs || null,
        reviewedAt: new Date(),
      },
    });

    // 2. Log LearningActivity in the existing activity system
    try {
      await prisma.learningActivity.create({
        data: {
          userId,
          problemId,
          activityType: 'FLASHCARD_REVIEWED',
          activityLevel: 2,
          metadata: {
            cardId,
            isCorrect,
            responseTimeMs,
          },
        },
      });

      // 3. Increment review count in VaultProgress
      await prisma.vaultProgress.upsert({
        where: {
          uq_progress_user_problem: {
            userId,
            problemId,
          },
        },
        update: {
          reviewCount: { increment: 1 },
          lastOpenedAt: new Date(),
        },
        create: {
          userId,
          problemId,
          reviewCount: 1,
          openCount: 1,
          lastOpenedAt: new Date(),
        },
      });
    } catch (actErr: any) {
      logger.warn({ error: actErr?.message }, '[Flashcards] Failed to log learning activity or update progress');
    }

    logger.info(
      { userId, cardId, problemId, isCorrect, reviewId: review.id },
      '[Flashcards] Recorded review interaction successfully'
    );

    // Invalidate stale study plan cache
    await learningRepository.clearStudyPlanCache(userId);

    return {
      success: true,
      reviewId: review.id,
    };
  }
}

export const flashcardsService = new FlashcardsService();

