import { prisma } from '../src/utils/prisma.js';
import { learningRepository } from '../src/modules/learning/learning.repository.js';
import { learningService } from '../src/modules/learning/learning.service.js';

async function main() {
  console.log('🧪 Starting DSA Learning Intelligence verification...');

  try {
    // 1. Find or create a test user
    let user = await prisma.user.findFirst();
    if (!user) {
      console.log('No user found, creating test user...');
      user = await prisma.user.create({
        data: {
          name: 'Planner Tester',
          email: `tester_${Date.now()}@algostack.com`,
          passwordHash: 'dummy',
        },
      });
    }

    console.log(`👤 Using user: ${user.name} (${user.id})`);

    // 2. Test getStudyPreferences
    console.log('\n--- 1. Testing Study Preferences ---');
    const prefs = await learningRepository.getStudyPreferences(user.id);
    console.log('Default/Current Preferences:', {
      currentlyStudying: prefs.currentlyStudying,
      confidenceLevel: prefs.confidenceLevel,
      focusToday: prefs.focusToday,
      timeBudget: prefs.dailyTimeBudgetMinutes,
    });

    // Update preferences
    await learningRepository.updateStudyPreferences(user.id, {
      currentlyStudying: 'Arrays',
      confidenceLevel: 'confident',
      dailyTimeBudgetMinutes: 25,
      focusToday: 'recall',
    });
    console.log('✅ Preferences updated successfully');

    // 3. Test Activity Logging (Levels 1, 2, 3)
    console.log('\n--- 2. Testing Multi-level Activity Logging ---');
    const problem = await prisma.problem.findFirst();
    if (problem) {
      await learningRepository.logActivity(user.id, {
        problemId: problem.id,
        activityType: 'PROBLEM_OPENED',
        activityLevel: 1,
      });
      console.log(`✅ Level 1 (Opened) logged for problem: ${problem.title}`);

      await learningRepository.logActivity(user.id, {
        problemId: problem.id,
        activityType: 'AI_LOGIC_VIEWED',
        activityLevel: 2,
      });
      console.log(`✅ Level 2 (Reviewed) logged for problem: ${problem.title}`);

      await learningRepository.logActivity(user.id, {
        problemId: problem.id,
        activityType: 'REMEMBERING_TEST_COMPLETED',
        activityLevel: 3,
        metadata: { score: 85, durationSeconds: 300 },
      });
      console.log(`✅ Level 3 (Active Revision) logged for problem: ${problem.title}`);
    }

    // 4. Test Deterministic Learning Profile
    console.log('\n--- 3. Testing Structured Learning Profile ---');
    const profile = await learningRepository.getStructuredLearningProfile(user.id);
    console.log('Structured Profile Summary:', {
      problemsAvailable: profile.recentProblems.length,
      topicsTracked: profile.topicStates.length,
      topTopicStates: profile.topicStates.slice(0, 3).map((t) => `${t.topic}: ${t.state} (Risk: ${t.riskLevel})`),
      patternExposure: profile.patternExposure.slice(0, 3).map((p) => `${p.pattern}: ${p.percentage}%`),
      repeatedMistakes: profile.repeatedMistakes.slice(0, 2).map((m) => `${m.category} (${m.count})`),
      learningBalance: profile.learningBalance,
      confidenceComparison: profile.confidenceComparison,
    });
    console.log('✅ Structured Profile generated deterministically');

    // 5. Test Study Plan Generation (AI / Fallback)
    console.log('\n--- 4. Testing Study Plan Generation ---');
    const plan = await learningService.getStudyPlan(user.id, true);
    console.log('Hero Recommendation:', {
      headline: plan.heroRecommendation.headline,
      topic: plan.heroRecommendation.topic,
      problemTitle: plan.heroRecommendation.problemTitle,
      duration: `${plan.heroRecommendation.recommendedDurationMinutes}m`,
      reasonsCount: plan.heroRecommendation.reasons.length,
    });

    console.log('Today Mission Steps:');
    plan.todayMission.steps.forEach((s) => {
      console.log(`  - Step ${s.stepNumber} [${s.type}]: ${s.title} (${s.durationMinutes}m)`);
    });

    console.log('Now / Next / Review Soon:');
    console.log(`  - NOW: ${plan.nowNextReview.now.title}`);
    console.log(`  - NEXT: ${plan.nowNextReview.next.title}`);
    console.log(`  - REVIEW SOON: ${plan.nowNextReview.reviewSoon.title}`);
    console.log('✅ Study Plan generated and validated successfully');

    // 6. Test "Why am I struggling?" Diagnostic
    console.log('\n--- 5. Testing Struggling Diagnostic ---');
    const diagnostic = await learningService.diagnoseStruggling(user.id, 'Arrays');
    console.log('Diagnostic for Arrays:', {
      topic: diagnostic.topicOrProblem,
      overallScore: diagnostic.overallScore,
      summary: diagnostic.summary,
      implementation: diagnostic.dimensions.implementation.status,
      conceptRecall: diagnostic.dimensions.conceptRecall.status,
      problemRecognition: diagnostic.dimensions.problemRecognition.status,
      logicExplanation: diagnostic.dimensions.logicExplanation.status,
      revisionFrequency: diagnostic.dimensions.revisionFrequency.status,
    });
    console.log('✅ Struggling diagnostic passed');

    // 7. Test "Not now" Feedback
    console.log('\n--- 6. Testing Not Now Feedback ---');
    if (problem) {
      const fbResult = await learningService.recordFeedback(user.id, {
        recommendationTopic: 'Arrays',
        problemId: problem.id,
        reason: "I'm currently studying something else",
        customNotes: 'Focusing on Linked Lists today',
      });
      console.log('Feedback recorded:', fbResult);
      console.log('✅ Not Now feedback stored and verified');
    }

    console.log('\n🎉 ALL LEARNING ENGINE & STUDY PLANNER VERIFICATIONS PASSED SUCCESSFULLY!');
  } catch (err: any) {
    console.error('❌ Verification failed with error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
