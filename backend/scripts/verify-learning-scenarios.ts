import { prisma } from '../src/utils/prisma.js';
import { learningRepository } from '../src/modules/learning/learning.repository.js';
import { learningService } from '../src/modules/learning/learning.service.js';

interface TestResult {
  scenario: string;
  name: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function assert(scenario: string, name: string, condition: boolean, details: string) {
  results.push({
    scenario,
    name,
    passed: condition,
    details: condition ? `PASSED: ${details}` : `FAILED: ${details}`,
  });
  const symbol = condition ? '✅' : '❌';
  console.log(`${symbol} [${scenario}] ${name} -> ${details}`);
}

async function runVerification() {
  console.log('🚀 Running Learning Engine Verification for Scenarios A through I...\n');

  const testUserPrefix = `scenario_test_${Date.now()}`;

  const userA = await prisma.user.create({
    data: {
      name: 'Scenario User A',
      email: `${testUserPrefix}_a@algostack.com`,
      passwordHash: 'dummyhash',
    },
  });

  const userB = await prisma.user.create({
    data: {
      name: 'Scenario User B',
      email: `${testUserPrefix}_b@algostack.com`,
      passwordHash: 'dummyhash',
    },
  });

  const createdProblemIds: string[] = [];

  try {
    // 1. Prepare problems with canonical tags
    const testProbArrays1 = await prisma.problem.create({
      data: {
        title: `Two Sum Scenario ${Date.now()}`,
        slug: `two-sum-scenario-${Date.now()}`,
        difficulty: 'Easy',
        description: 'Two sum description',
        acceptanceRate: 50.0,
        sourceUrl: 'https://example.com/two-sum',
        tags: {
          create: [{ tag: { connectOrCreate: { where: { name: 'Arrays' }, create: { name: 'Arrays' } } } }],
        },
      },
      include: { tags: { include: { tag: true } } },
    });
    createdProblemIds.push(testProbArrays1.id);

    const testProbArrays2 = await prisma.problem.create({
      data: {
        title: `3Sum Scenario ${Date.now()}`,
        slug: `3sum-scenario-${Date.now()}`,
        difficulty: 'Medium',
        description: '3Sum description',
        acceptanceRate: 45.0,
        sourceUrl: 'https://example.com/3sum',
        tags: {
          create: [{ tag: { connectOrCreate: { where: { name: 'Arrays' }, create: { name: 'Arrays' } } } }],
        },
      },
      include: { tags: { include: { tag: true } } },
    });
    createdProblemIds.push(testProbArrays2.id);

    const testProbTrees = await prisma.problem.create({
      data: {
        title: `Invert Tree Scenario ${Date.now()}`,
        slug: `invert-tree-scenario-${Date.now()}`,
        difficulty: 'Easy',
        description: 'Invert tree description',
        acceptanceRate: 60.0,
        sourceUrl: 'https://example.com/invert-tree',
        tags: {
          create: [{ tag: { connectOrCreate: { where: { name: 'Trees' }, create: { name: 'Trees' } } } }],
        },
      },
      include: { tags: { include: { tag: true } } },
    });
    createdProblemIds.push(testProbTrees.id);

    const testProbGraphs = await prisma.problem.create({
      data: {
        title: `Clone Graph Scenario ${Date.now()}`,
        slug: `clone-graph-scenario-${Date.now()}`,
        difficulty: 'Medium',
        description: 'Clone graph description',
        acceptanceRate: 55.0,
        sourceUrl: 'https://example.com/clone-graph',
        tags: {
          create: [{ tag: { connectOrCreate: { where: { name: 'Graphs' }, create: { name: 'Graphs' } } } }],
        },
      },
      include: { tags: { include: { tag: true } } },
    });
    createdProblemIds.push(testProbGraphs.id);

    const testProbDP = await prisma.problem.create({
      data: {
        title: `Coin Change Scenario ${Date.now()}`,
        slug: `coin-change-scenario-${Date.now()}`,
        difficulty: 'Medium',
        description: 'Coin change description',
        acceptanceRate: 40.0,
        sourceUrl: 'https://example.com/coin-change',
        tags: {
          create: [{ tag: { connectOrCreate: { where: { name: 'Dynamic Programming' }, create: { name: 'Dynamic Programming' } } } }],
        },
      },
      include: { tags: { include: { tag: true } } },
    });
    createdProblemIds.push(testProbDP.id);

    console.log('--- TEST DATA PREPARED ---\n');

    // =========================================================================
    // SCENARIO A: High test score (95%)
    // =========================================================================
    console.log('--- Running Scenario A: High test score (95%) ---');
    await prisma.rememberingAttempt.create({
      data: {
        userId: userA.id,
        problemId: testProbTrees.id,
        code: 'Active Recall Assessment (Moderate): 95%',
        language: 'python',
        output: 'Score: 95%',
        result: 'Passed',
        durationSeconds: 180,
        completedAt: new Date(),
      },
    });
    await prisma.vaultProgress.create({
      data: {
        userId: userA.id,
        problemId: testProbTrees.id,
        status: 'Solved',
        rememberingTest: true,
        testCompletedAt: new Date(),
        lastActiveRevisionAt: new Date(),
      },
    });

    const profileA = await learningRepository.getStructuredLearningProfile(userA.id);
    const treesTopic = profileA.topicStates.find((t) => t.topic.toLowerCase() === 'trees');
    const treesProblem = profileA.recentProblems.find((p) => p.id === testProbTrees.id);

    assert(
      'Scenario A',
      'Topic state should be Stable',
      treesTopic?.state === 'Stable',
      `State: ${treesTopic?.state}`
    );
    assert(
      'Scenario A',
      'Topic status category should be Demonstrated strength',
      treesTopic?.statusCategory === 'Demonstrated strength',
      `Status Category: ${treesTopic?.statusCategory}`
    );
    assert(
      'Scenario A',
      'Risk level should be Low',
      treesTopic?.riskLevel === 'Low',
      `Risk level: ${treesTopic?.riskLevel}`
    );
    assert(
      'Scenario A',
      'Problem status category should be Demonstrated strength',
      treesProblem?.statusCategory === 'Demonstrated strength',
      `Problem status: ${treesProblem?.statusCategory}, score: ${treesProblem?.avgTestScore}%`
    );

    // =========================================================================
    // SCENARIO B: Improved score (35% -> 90%)
    // =========================================================================
    console.log('\n--- Running Scenario B: Improved score (35% -> 90%) ---');
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    // Attempt 1: 35%
    await prisma.rememberingAttempt.create({
      data: {
        userId: userA.id,
        problemId: testProbGraphs.id,
        code: 'Active Recall Assessment (Moderate): 35%',
        language: 'python',
        output: 'Score: 35%',
        result: 'Failed',
        durationSeconds: 240,
        completedAt: threeDaysAgo,
      },
    });
    // Attempt 2: 90%
    await prisma.rememberingAttempt.create({
      data: {
        userId: userA.id,
        problemId: testProbGraphs.id,
        code: 'Active Recall Assessment (Moderate): 90%',
        language: 'python',
        output: 'Score: 90%',
        result: 'Passed',
        durationSeconds: 150,
        completedAt: new Date(),
      },
    });
    await prisma.vaultProgress.create({
      data: {
        userId: userA.id,
        problemId: testProbGraphs.id,
        status: 'Solved',
        rememberingTest: true,
        testCompletedAt: new Date(),
        lastActiveRevisionAt: new Date(),
      },
    });

    const profileB = await learningRepository.getStructuredLearningProfile(userA.id);
    const graphsTopic = profileB.topicStates.find((t) => t.topic.toLowerCase() === 'graphs');
    const graphsProblem = profileB.recentProblems.find((p) => p.id === testProbGraphs.id);

    assert(
      'Scenario B',
      'Topic state should be Improving or Stable (not Recall Weak)',
      graphsTopic?.state === 'Improving' || graphsTopic?.state === 'Stable',
      `Topic State: ${graphsTopic?.state}`
    );
    assert(
      'Scenario B',
      'Problem is flagged as isImproving',
      graphsProblem?.isImproving === true,
      `isImproving: ${graphsProblem?.isImproving}`
    );
    assert(
      'Scenario B',
      'Problem effectiveScore is protected to recent 90%',
      graphsProblem?.effectiveScore === 90,
      `effectiveScore: ${graphsProblem?.effectiveScore}%`
    );
    assert(
      'Scenario B',
      'Problem status category is Improving',
      graphsProblem?.statusCategory === 'Improving',
      `Problem status: ${graphsProblem?.statusCategory}`
    );

    // =========================================================================
    // SCENARIO C: Strong recall (90%), last revised 21 days ago
    // =========================================================================
    console.log('\n--- Running Scenario C: Strong recall (90%), last revised 21 days ago ---');
    const twentyOneDaysAgo = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000);
    await prisma.rememberingAttempt.create({
      data: {
        userId: userA.id,
        problemId: testProbDP.id,
        code: 'Active Recall Assessment (Moderate): 90%',
        language: 'python',
        output: 'Score: 90%',
        result: 'Passed',
        durationSeconds: 190,
        completedAt: twentyOneDaysAgo,
      },
    });
    await prisma.vaultProgress.create({
      data: {
        userId: userA.id,
        problemId: testProbDP.id,
        status: 'Solved',
        rememberingTest: true,
        testCompletedAt: twentyOneDaysAgo,
        lastActiveRevisionAt: twentyOneDaysAgo,
      },
    });

    const profileC = await learningRepository.getStructuredLearningProfile(userA.id);
    const dpTopic = profileC.topicStates.find((t) => t.topic.toLowerCase() === 'dynamic programming');
    const dpProblem = profileC.recentProblems.find((p) => p.id === testProbDP.id);

    assert(
      'Scenario C',
      'Topic state should be Refresh Soon (Needs revision, not Recall Weak)',
      dpTopic?.state === 'Refresh Soon',
      `Topic State: ${dpTopic?.state}`
    );
    assert(
      'Scenario C',
      'Topic statusCategory should be Needs revision',
      dpTopic?.statusCategory === 'Needs revision',
      `Status Category: ${dpTopic?.statusCategory}`
    );
    assert(
      'Scenario C',
      'Problem status category should be Needs revision',
      dpProblem?.statusCategory === 'Needs revision',
      `Problem status: ${dpProblem?.statusCategory}, daysSince: ${dpProblem?.daysSinceRevision}`
    );

    // =========================================================================
    // SCENARIO D: Repeated low performance (40%, 45%)
    // =========================================================================
    console.log('\n--- Running Scenario D: Repeated low performance (40%, 45%) ---');
    const lowPerfProb = await prisma.problem.create({
      data: {
        title: `Low Perf Greedy Scenario ${Date.now()}`,
        slug: `low-perf-greedy-scen-${Date.now()}`,
        difficulty: 'Hard',
        description: 'Greedy description',
        acceptanceRate: 35.0,
        sourceUrl: 'https://example.com/greedy-low',
        tags: {
          create: [{ tag: { connectOrCreate: { where: { name: 'Greedy' }, create: { name: 'Greedy' } } } }],
        },
      },
    });
    createdProblemIds.push(lowPerfProb.id);

    await prisma.rememberingAttempt.create({
      data: {
        userId: userA.id,
        problemId: lowPerfProb.id,
        code: 'Active Recall Assessment (Moderate): 40%',
        language: 'python',
        output: 'Score: 40%',
        result: 'Failed',
        durationSeconds: 300,
        completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
    });
    await prisma.rememberingAttempt.create({
      data: {
        userId: userA.id,
        problemId: lowPerfProb.id,
        code: 'Active Recall Assessment (Moderate): 45%',
        language: 'python',
        output: 'Score: 45%',
        result: 'Failed',
        durationSeconds: 280,
        completedAt: new Date(),
      },
    });
    await prisma.vaultProgress.create({
      data: {
        userId: userA.id,
        problemId: lowPerfProb.id,
        status: 'In_Progress',
        rememberingTest: true,
        testCompletedAt: new Date(),
        lastActiveRevisionAt: new Date(),
      },
    });

    const profileD = await learningRepository.getStructuredLearningProfile(userA.id);
    const greedyTopic = profileD.topicStates.find((t) => t.topic.toLowerCase() === 'greedy');
    const greedyProblem = profileD.recentProblems.find((p) => p.id === lowPerfProb.id);

    assert(
      'Scenario D',
      'Topic state should be Recall Weak',
      greedyTopic?.state === 'Recall Weak',
      `Topic State: ${greedyTopic?.state}`
    );
    assert(
      'Scenario D',
      'Topic risk level should be High',
      greedyTopic?.riskLevel === 'High',
      `Risk Level: ${greedyTopic?.riskLevel}`
    );
    assert(
      'Scenario D',
      'Problem status category should be Possible knowledge gap',
      greedyProblem?.statusCategory === 'Possible knowledge gap',
      `Problem status: ${greedyProblem?.statusCategory}, score: ${greedyProblem?.avgTestScore}%`
    );

    // =========================================================================
    // SCENARIO E: No test history for topic/problem
    // =========================================================================
    console.log('\n--- Running Scenario E: No test history ---');
    const untestedProb = await prisma.problem.create({
      data: {
        title: `Untested Backtracking Scenario ${Date.now()}`,
        slug: `untested-backtracking-scen-${Date.now()}`,
        difficulty: 'Medium',
        description: 'Backtracking description',
        acceptanceRate: 40.0,
        sourceUrl: 'https://example.com/backtracking-untested',
        tags: {
          create: [{ tag: { connectOrCreate: { where: { name: 'Backtracking' }, create: { name: 'Backtracking' } } } }],
        },
      },
    });
    createdProblemIds.push(untestedProb.id);

    await prisma.vaultProgress.create({
      data: {
        userId: userA.id,
        problemId: untestedProb.id,
        status: 'In_Progress',
        openCount: 2,
        reviewCount: 1,
      },
    });

    const profileE = await learningRepository.getStructuredLearningProfile(userA.id);
    const btTopic = profileE.topicStates.find((t) => t.topic.toLowerCase() === 'backtracking');
    const btProblem = profileE.recentProblems.find((p) => p.id === untestedProb.id);

    assert(
      'Scenario E',
      'Topic state should be Not Enough Data',
      btTopic?.state === 'Not Enough Data',
      `Topic State: ${btTopic?.state}`
    );
    assert(
      'Scenario E',
      'Topic avgTestScore should be null (no fake 60)',
      btTopic?.avgTestScore === null,
      `avgTestScore: ${btTopic?.avgTestScore}`
    );
    assert(
      'Scenario E',
      'Problem status category should be Insufficient evidence',
      btProblem?.statusCategory === 'Insufficient evidence',
      `Problem status: ${btProblem?.statusCategory}`
    );

    // Diagnostic on untested problem should return Insufficient Evidence with null score
    const diagnosticE = await learningService.diagnoseStruggling(userA.id, untestedProb.title);
    assert(
      'Scenario E',
      'Diagnostic conceptRecall dimension has null score',
      diagnosticE.dimensions.conceptRecall.score === null,
      `Score: ${diagnosticE.dimensions.conceptRecall.score}`
    );
    assert(
      'Scenario E',
      'Diagnostic conceptRecall status is Insufficient Evidence',
      diagnosticE.dimensions.conceptRecall.status === 'Insufficient Evidence',
      `Status: ${diagnosticE.dimensions.conceptRecall.status}`
    );

    // =========================================================================
    // SCENARIO F: Multiple problems under one topic with varying performance
    // =========================================================================
    console.log('\n--- Running Scenario F: Multiple problems under one topic ---');
    // Problem 1 (testProbArrays1): 95%
    await prisma.rememberingAttempt.create({
      data: {
        userId: userA.id,
        problemId: testProbArrays1.id,
        code: 'Active Recall Assessment (Moderate): 95%',
        language: 'python',
        output: 'Score: 95%',
        result: 'Passed',
        durationSeconds: 120,
        completedAt: new Date(),
      },
    });
    await prisma.vaultProgress.create({
      data: {
        userId: userA.id,
        problemId: testProbArrays1.id,
        status: 'Solved',
        rememberingTest: true,
        testCompletedAt: new Date(),
        lastActiveRevisionAt: new Date(),
      },
    });

    // Problem 2 (testProbArrays2): 40%
    await prisma.rememberingAttempt.create({
      data: {
        userId: userA.id,
        problemId: testProbArrays2.id,
        code: 'Active Recall Assessment (Moderate): 40%',
        language: 'python',
        output: 'Score: 40%',
        result: 'Failed',
        durationSeconds: 290,
        completedAt: new Date(),
      },
    });
    await prisma.vaultProgress.create({
      data: {
        userId: userA.id,
        problemId: testProbArrays2.id,
        status: 'In_Progress',
        rememberingTest: true,
        testCompletedAt: new Date(),
        lastActiveRevisionAt: new Date(),
      },
    });

    const profileF = await learningRepository.getStructuredLearningProfile(userA.id);
    const prob1 = profileF.recentProblems.find((p) => p.id === testProbArrays1.id);
    const prob2 = profileF.recentProblems.find((p) => p.id === testProbArrays2.id);
    const arraysTopic = profileF.topicStates.find((t) => t.topic.toLowerCase() === 'arrays');

    assert(
      'Scenario F',
      'Problem 1 (Two Sum) retains Demonstrated strength (95%)',
      prob1?.statusCategory === 'Demonstrated strength' && prob1?.avgTestScore === 95,
      `Problem 1: ${prob1?.statusCategory}, ${prob1?.avgTestScore}%`
    );
    assert(
      'Scenario F',
      'Problem 2 (3Sum) retains Possible knowledge gap (40%)',
      prob2?.statusCategory === 'Possible knowledge gap' && prob2?.avgTestScore === 40,
      `Problem 2: ${prob2?.statusCategory}, ${prob2?.avgTestScore}%`
    );
    assert(
      'Scenario F',
      'Arrays topic state reflects aggregate balance (Needs Practice)',
      arraysTopic?.state === 'Needs Practice',
      `Arrays Topic State: ${arraysTopic?.state}, avgScore: ${arraysTopic?.avgTestScore}%`
    );

    // =========================================================================
    // SCENARIO G: Fresh test result after cached plan
    // =========================================================================
    console.log('\n--- Running Scenario G: Cache Invalidation ---');
    const initialPlan = (learningService as any).buildDeterministicPlan(profileF);
    assert('Scenario G', 'Initial plan generated', !!initialPlan.heroRecommendation, 'Plan created');

    // Invalidate cache as happens after test completion
    await learningRepository.clearStudyPlanCache(userA.id);

    // Fresh plan generated without error
    const freshPlan = (learningService as any).buildDeterministicPlan(profileF);
    assert('Scenario G', 'Fresh plan generated after cache invalidation', !!freshPlan.heroRecommendation, 'Fresh plan generated successfully');

    // =========================================================================
    // SCENARIO H: Two different users (Strict Isolation)
    // =========================================================================
    console.log('\n--- Running Scenario H: Two different users (Strict Isolation) ---');
    const profileUserB = await learningRepository.getStructuredLearningProfile(userB.id);

    assert(
      'Scenario H',
      'User B has 0 tests completed in stats',
      profileUserB.stats.testsCompleted === 0,
      `User B tests: ${profileUserB.stats.testsCompleted}`
    );
    assert(
      'Scenario H',
      'User B has no test scores on any topic',
      profileUserB.topicStates.every((ts) => ts.avgTestScore === null && ts.state === 'Not Enough Data'),
      'All User B topics have null test scores and Not Enough Data'
    );
    assert(
      'Scenario H',
      'User B recentProblems has no bleed from User A',
      profileUserB.recentProblems.length === 0,
      `User B recent problems count: ${profileUserB.recentProblems.length}`
    );

    // =========================================================================
    // SCENARIO I: AI failure / fallback scenario
    // =========================================================================
    console.log('\n--- Running Scenario I: AI Fallback Plan ---');
    const fallbackPlan = (learningService as any).buildDeterministicPlan(profileF);

    assert(
      'Scenario I',
      'Fallback plan generates valid heroRecommendation',
      !!fallbackPlan.heroRecommendation && !!fallbackPlan.heroRecommendation.problemTitle,
      `Hero title: ${fallbackPlan.heroRecommendation.problemTitle}, target: ${fallbackPlan.heroRecommendation.targetSection}`
    );
    assert(
      'Scenario I',
      'Fallback plan generates exactly 3 todayMission steps',
      fallbackPlan.todayMission.steps.length === 3,
      `Mission steps count: ${fallbackPlan.todayMission.steps.length}`
    );
    assert(
      'Scenario I',
      'Fallback plan targets real problem from user vault',
      profileF.recentProblems.some((p) => p.id === fallbackPlan.heroRecommendation.problemId),
      `Problem ID ${fallbackPlan.heroRecommendation.problemId} belongs to user`
    );

    // Print summary
    console.log('\n=============================================');
    console.log('🏁 VERIFICATION SUMMARY');
    console.log('=============================================');
    const passedCount = results.filter((r) => r.passed).length;
    const totalCount = results.length;
    console.log(`Total Scenarios: 9 (Scenarios A through I)`);
    console.log(`Total Assertions: ${totalCount}`);
    console.log(`Passed: ${passedCount}`);
    console.log(`Failed: ${totalCount - passedCount}`);

    if (passedCount === totalCount) {
      console.log('\n🎉 ALL 9 SCENARIOS VERIFIED AND PASSED WITH 100% SUCCESS!');
    } else {
      console.error('\n❌ SOME ASSERTIONS FAILED. Review output above.');
      process.exitCode = 1;
    }
  } finally {
    // Cleanup test data
    await prisma.rememberingAttempt.deleteMany({ where: { userId: { in: [userA.id, userB.id] } } });
    await prisma.vaultProgress.deleteMany({ where: { userId: { in: [userA.id, userB.id] } } });
    await prisma.userStudyPreference.deleteMany({ where: { userId: { in: [userA.id, userB.id] } } });
    await prisma.user.deleteMany({ where: { id: { in: [userA.id, userB.id] } } });
    if (createdProblemIds.length > 0) {
      await prisma.problemTag.deleteMany({ where: { problemId: { in: createdProblemIds } } });
      await prisma.problem.deleteMany({ where: { id: { in: createdProblemIds } } });
    }
  }
}

runVerification()
  .catch((e) => {
    console.error('Fatal error in verification:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
