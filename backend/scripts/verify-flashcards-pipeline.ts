import { prisma } from '../src/utils/prisma.js';
import { flashcardsService } from '../src/modules/flashcards/flashcards.service.js';
import { learningRepository } from '../src/modules/learning/learning.repository.js';

async function runValidation() {
  console.log('🚀 ===============================================================');
  console.log('   ALGOSTACK FLASHCARDS PRODUCTION VALIDATION PIPELINE');
  console.log('=================================================================\n');

  try {
    // 0. Setup: Ensure test user and Two Sum problem
    let user = await prisma.user.findFirst();
    if (!user) {
      user = await prisma.user.create({
        data: {
          name: 'Flashcard Test User',
          email: `fc_tester_${Date.now()}@algostack.com`,
          passwordHash: 'dummy',
        },
      });
    }
    console.log(`👤 Using user: ${user.name} (${user.id})`);

    const problem = await prisma.problem.findUnique({
      where: { slug: 'two-sum' },
      include: {
        tags: { include: { tag: true } },
        intelligence: true,
      },
    });

    if (!problem) {
      throw new Error('Problem "two-sum" not found in PostgreSQL.');
    }
    console.log(`📘 Target problem: "${problem.title}" (slug: ${problem.slug}, id: ${problem.id})`);
    console.log(`🏷️  Tags: ${problem.tags.map((t) => t.tag.name).join(', ')}`);
    console.log(`🧠 Core Pattern: ${problem.intelligence?.coreIdeaPattern || 'N/A'}`);

    // Clean any prior cards for this specific test user to ensure a fresh test cycle
    await prisma.flashcardReview.deleteMany({ where: { userId: user.id } });
    await prisma.flashcard.deleteMany({ where: { userId: user.id, problemId: problem.id } });

    // -------------------------------------------------------------------------
    // TEST 1: Initial 25-card generation
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 1: Initial 25-card generation for Two Sum ---');
    const initialResult = await flashcardsService.getProblemCards(user.id, problem.slug);
    console.log(`✅ Loaded ${initialResult.cards.length} cards (target: 25)`);
    if (initialResult.cards.length !== 25) {
      throw new Error(`Expected exactly 25 cards, got ${initialResult.cards.length}`);
    }

    const initialDbCount = await prisma.flashcard.count({
      where: { userId: user.id, problemId: problem.id },
    });
    console.log(`✅ PostgreSQL verification: ${initialDbCount} cards saved in DB`);
    if (initialDbCount !== 25) {
      throw new Error(`Expected 25 cards in DB, found ${initialDbCount}`);
    }

    const first25Ids = new Set(initialResult.cards.map((c) => c.id));

    // -------------------------------------------------------------------------
    // TEST 2: Page Refresh / Re-query (No regeneration)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 2: Refresh Page / Re-fetch (Persistence check) ---');
    const refreshResult = await flashcardsService.getProblemCards(user.id, problem.slug);
    console.log(`✅ Fetched ${refreshResult.cards.length} cards from DB on refresh`);
    if (refreshResult.cards.length !== 25) {
      throw new Error(`Expected 25 cards on refresh, got ${refreshResult.cards.length}`);
    }

    const refreshedIds = refreshResult.cards.map((c) => c.id);
    const allMatch = refreshedIds.every((id) => first25Ids.has(id));
    if (!allMatch) {
      throw new Error('Refreshed cards do not match original 25 cards! Cards were unexpectedly regenerated.');
    }
    console.log('✅ Confirmed: Exact same 25 cards loaded from PostgreSQL without regeneration.');

    // -------------------------------------------------------------------------
    // TEST 3: Add More Cards (25 -> 50)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 3: Add More Cards: 25 + 25 = 50 Cards ---');
    const batch2Result = await flashcardsService.addMoreCards(user.id, problem.slug);
    console.log(`✅ Batch 2 generated. Total cards now: ${batch2Result.totalCards}, Added: ${batch2Result.addedCount}`);
    if (batch2Result.totalCards !== 50) {
      throw new Error(`Expected 50 total cards, got ${batch2Result.totalCards}`);
    }

    // Verify original 25 cards remain intact
    const originalStillPresent = Array.from(first25Ids).every((id) =>
      batch2Result.cards.some((c) => c.id === id)
    );
    if (!originalStillPresent) {
      throw new Error('Original 25 cards were modified or replaced!');
    }
    console.log('✅ Confirmed: Original 25 cards remain intact + 25 new cards added.');

    // -------------------------------------------------------------------------
    // TEST 4: Add More Cards (50 -> 75)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 4: Add More Cards: 50 + 25 = 75 Cards ---');
    const batch3Result = await flashcardsService.addMoreCards(user.id, problem.slug);
    console.log(`✅ Batch 3 generated. Total cards now: ${batch3Result.totalCards}, Added: ${batch3Result.addedCount}`);
    if (batch3Result.totalCards !== 75) {
      throw new Error(`Expected 75 total cards, got ${batch3Result.totalCards}`);
    }

    // -------------------------------------------------------------------------
    // TEST 5: Add More Cards (75 -> 100)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 5: Add More Cards: 75 + 25 = 100 Cards ---');
    const batch4Result = await flashcardsService.addMoreCards(user.id, problem.slug);
    console.log(`✅ Batch 4 generated. Total cards now: ${batch4Result.totalCards}, Added: ${batch4Result.addedCount}`);
    if (batch4Result.totalCards !== 100) {
      throw new Error(`Expected 100 total cards, got ${batch4Result.totalCards}`);
    }

    // -------------------------------------------------------------------------
    // TEST 6: Strict 100-Card Limit Enforcement
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 6: 100-Card Cap Enforcement (No 101st card) ---');
    let capBlocked = false;
    try {
      await flashcardsService.addMoreCards(user.id, problem.slug);
    } catch (err: any) {
      capBlocked = true;
      console.log(`✅ Cap correctly enforced with message: "${err.message}"`);
    }

    if (!capBlocked) {
      throw new Error('Limit failed! Expected exception when attempting to exceed 100 cards.');
    }

    const finalDbCount = await prisma.flashcard.count({
      where: { userId: user.id, problemId: problem.id },
    });
    console.log(`✅ Final PostgreSQL count: ${finalDbCount} (Hard cap strictly at 100)`);
    if (finalDbCount !== 100) {
      throw new Error(`Database has ${finalDbCount} cards, expected exactly 100.`);
    }

    // -------------------------------------------------------------------------
    // TEST 7: Quality Inspection: Coverage, Categories & No Duplicates
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 7: Card Quality, Diversity & Deduplication Check ---');
    const all100Cards = await prisma.flashcard.findMany({
      where: { userId: user.id, problemId: problem.id },
    });

    const categoriesFound = new Set<string>();
    const questionsSeen = new Set<string>();
    let duplicateFound = false;

    for (const c of all100Cards) {
      categoriesFound.add(c.category);
      const normalized = c.question.toLowerCase().replace(/[^\w\s]/g, '').trim();
      if (questionsSeen.has(normalized)) {
        duplicateFound = true;
        console.error(`❌ Duplicate question detected: "${c.question}"`);
      }
      questionsSeen.add(normalized);
    }

    if (duplicateFound) {
      throw new Error('Duplicate questions were found in the saved card set!');
    }

    console.log(`✅ Total distinct questions: ${questionsSeen.size} / 100`);
    console.log(`✅ Categories represented (${categoriesFound.size}):`, Array.from(categoriesFound).join(', '));
    console.log('Sample generated questions from across the batches:');
    console.log(` 1. [${all100Cards[0].category}] ${all100Cards[0].question}`);
    console.log(` 2. [${all100Cards[24].category}] ${all100Cards[24].question}`);
    console.log(` 3. [${all100Cards[49].category}] ${all100Cards[49].question}`);
    console.log(` 4. [${all100Cards[74].category}] ${all100Cards[74].question}`);
    console.log(` 5. [${all100Cards[99].category}] ${all100Cards[99].question}`);

    // -------------------------------------------------------------------------
    // TEST 8: Review Tracking
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 8: Review Tracking Persistence ---');
    const sampleCard1 = all100Cards[0];
    const sampleCard2 = all100Cards[1];
    const sampleCard3 = all100Cards[2];
    const sampleCard4 = all100Cards[3];

    // Submit reviews: 3 correct, 1 incorrect (Expected recall: 75%)
    await flashcardsService.recordReview(user.id, {
      cardId: sampleCard1.id,
      problemId: problem.id,
      isCorrect: true,
      responseTimeMs: 3200,
    });
    await flashcardsService.recordReview(user.id, {
      cardId: sampleCard2.id,
      problemId: problem.id,
      isCorrect: true,
      responseTimeMs: 4500,
    });
    await flashcardsService.recordReview(user.id, {
      cardId: sampleCard3.id,
      problemId: problem.id,
      isCorrect: true,
      responseTimeMs: 2900,
    });
    await flashcardsService.recordReview(user.id, {
      cardId: sampleCard4.id,
      problemId: problem.id,
      isCorrect: false,
      responseTimeMs: 5100,
    });

    const reviewsInDb = await prisma.flashcardReview.findMany({
      where: { userId: user.id },
    });
    console.log(`✅ Stored ${reviewsInDb.length} flashcard reviews in PostgreSQL.`);
    if (reviewsInDb.length !== 4) {
      throw new Error(`Expected 4 reviews in DB, found ${reviewsInDb.length}`);
    }

    const activitiesInDb = await prisma.learningActivity.findMany({
      where: { userId: user.id, activityType: 'FLASHCARD_REVIEWED' },
    });
    console.log(`✅ Logged ${activitiesInDb.length} learning activities with type 'FLASHCARD_REVIEWED'.`);

    // -------------------------------------------------------------------------
    // TEST 9: Learning Engine Integration (Real Data, No Coming Soon)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 9: Learning Engine Structured Profile Integration ---');
    const profile = await learningRepository.getStructuredLearningProfile(user.id);

    console.log('Real Learning Engine Profile Flashcard Stats:');
    console.log(` - Flashcard Reviews Count: ${profile.stats.flashcardReviewsCount}`);
    console.log(` - Recall Rate: ${profile.stats.flashcardRecallRate}%`);
    console.log(` - Last Reviewed At: ${profile.stats.lastFlashcardReviewedAt}`);

    if (profile.stats.flashcardReviewsCount !== 4) {
      throw new Error(`Expected 4 reviews in learning profile stats, got ${profile.stats.flashcardReviewsCount}`);
    }

    if (profile.stats.flashcardRecallRate !== 75) {
      throw new Error(`Expected 75% recall rate (3/4 correct), got ${profile.stats.flashcardRecallRate}%`);
    }

    if (!profile.stats.lastFlashcardReviewedAt) {
      throw new Error('Expected real lastFlashcardReviewedAt date, got null/undefined');
    }

    console.log('\n🎉 ===============================================================');
    console.log('   ALL 9 VALIDATION TESTS PASSED PERFECTLY!');
    console.log('=================================================================\n');
  } catch (err: any) {
    console.error('\n❌ VALIDATION TEST FAILED:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runValidation();
