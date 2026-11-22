import { getSolutionCode } from '../data/problemLessonContent';
import {
  DEFAULT_VAULT_LANGUAGE,
  detectLanguageFromCode,
  normalizeVaultLanguage,
  type VaultLanguage,
} from '../features/vault/utils/language';
import type { Problem, ProblemIntelligence, SolutionExplanation, VaultContent } from '../types/domain';
import { solutionService } from './solutionService';

function parseComplexityRank(complexity: string): number {
  const normalized = complexity.toLowerCase().replace(/[^a-z0-9!^()]/g, '');
  if (normalized.includes('o(1)')) return 1;
  if (normalized.includes('o(logn)')) return 2;
  if (normalized.includes('o(n)')) return 3;
  if (normalized.includes('o(nlogn)')) return 4;
  if (normalized.includes('o(n^2)')) return 5;
  if (normalized.includes('o(2^n)')) return 6;
  if (normalized.includes('o(n!)')) return 7;

  if (normalized.includes('1')) return 1;
  if (normalized.includes('logn')) return 2;
  if (normalized.includes('nlogn')) return 4;
  if (normalized.includes('n^2')) return 5;
  if (normalized.includes('n')) return 3;
  return 99;
}

function checkIsBetter(
  origTime: string,
  origSpace: string,
  altTime: string,
  altSpace: string
): boolean {
  const origTimeRank = parseComplexityRank(origTime);
  const altTimeRank = parseComplexityRank(altTime);

  // 1. Better time complexity
  if (altTimeRank < origTimeRank) {
    return true;
  }

  // 2. Same time complexity, better space complexity
  if (altTimeRank === origTimeRank) {
    const origSpaceRank = parseComplexityRank(origSpace);
    const altSpaceRank = parseComplexityRank(altSpace);
    if (altSpaceRank < origSpaceRank) {
      return true;
    }
  }

  return false;
}

function inferApproach(sourceCode: string, intelligence: ProblemIntelligence): SolutionExplanation['label'] {
  const code = sourceCode.toLowerCase();
  const hub = intelligence.solutionHub;

  if (/\b(for\b.*\bfor\b|nested|o\(n\^2\))/i.test(sourceCode) || (code.includes('for') && code.split('for').length > 3)) {
    return hub.find((item) => item.label === 'Brute Force')?.label ?? 'Brute Force';
  }
  if (/\bsort\b|\btwo.?pointer|\bleft\b.*\bright\b/i.test(sourceCode)) {
    return hub.find((item) => item.label === 'Better')?.label ?? 'Better';
  }
  return hub.find((item) => item.label === 'Optimal')?.label ?? 'Optimal';
}

function buildBetterLogicPoints(
  original: SolutionExplanation,
  better: SolutionExplanation,
  userIsOptimal: boolean,
): string[] {
  if (userIsOptimal) {
    return [
      'Your solution is already optimal, so we present an alternative approach.',
      `Time complexity: ${better.timeComplexity}`,
      `Space complexity: ${better.spaceComplexity}`,
      ...better.steps.map((step) => step),
    ];
  }

  return [
    `Moves from ${original.timeComplexity} to ${better.timeComplexity} by eliminating repeated work.`,
    `Space profile shifts from ${original.spaceComplexity} to ${better.spaceComplexity} where the extra state pays for itself.`,
    `Readability improves because ${better.approach.charAt(0).toLowerCase()}${better.approach.slice(1)}`,
    'Interviewers prefer hearing the pattern name before diving into implementation details.',
    ...better.steps.map((step, index) => `${index + 1}. ${step}`),
  ];
}

const SEED_ALTERNATIVE_WALKTHROUGHS: Record<string, string> = {
  'two-sum': `**Input:** nums = [2,7,11,15], target = 9
**Output:** [0,1]
**Walkthrough:** The alternative solution uses two pointers on the sorted array. We pair each element with its index: \`[(2,0), (7,1), (11,2), (15,3)]\`. With left pointer at \`(2,0)\` and right pointer at \`(15,3)\`, the sum is \`17 > 9\`, so we move right to \`(11,2)\`. The sum is \`13 > 9\`, so we move right to \`(7,1)\`. The sum is \`9 == 9\`, so we return original indices \`[0, 1]\`.`,

  'valid-parentheses': `**Input:** s = "()[]{}"
**Output:** true
**Walkthrough:** The alternative solution pushes the expected closing brackets to a stack. When seeing \`(\`, it pushes \`)\`. When seeing \`[\`, it pushes \`]\`. When seeing \`{\`, it pushes \`}\`. For every closing bracket, it pops from the stack and checks for equality. The stack becomes empty and we return true.`,

  'binary-search': `**Input:** nums = [-1,0,3,5,9,12], target = 9
**Output:** 4
**Walkthrough:** The alternative recursive solution calculates the midpoint \`mid = 2\` (\`nums[2] = 3\`). Since \`3 < 9\`, it recurses on the right half \`[5, 9, 12]\`. Midpoint is \`nums[4] = 9\`. Since \`9 == 9\`, it returns the index \`4\`.`,

  'koko-eating-bananas': `**Input:** piles = [3,6,7,11], h = 8
**Output:** 4
**Walkthrough:** The alternative binary search on answer selects bounds \`left = 1\` and \`right = 11\`. It tests midpoints to find the minimum speed. At speed \`k = 4\`, Koko takes \`1 + 2 + 2 + 3 = 8\` hours, which is \\le 8, so speed \`4\` is recorded as a valid candidate and we narrow our search range.`,

  'number-of-islands': `**Input:** grid = [["1","1","0"], ["1","1","0"], ["0","0","0"]]
**Output:** 1
**Walkthrough:** The alternative Breadth-First Search (BFS) uses a queue instead of recursion to traverse the grid. When visiting cell \`(0,0)\`, it is added to the queue. Neighbors are popped and marked visited queue-style, identifying 1 island.`
};

export async function buildVaultContent(
  problem: Problem,
  intelligence?: ProblemIntelligence,
  language: VaultLanguage = DEFAULT_VAULT_LANGUAGE,
  solutionId?: string,
): Promise<VaultContent> {
  const userSolution = await solutionService.getSolution(solutionId ?? problem.id, problem.slug);
  const detectedLanguage = userSolution
    ? detectLanguageFromCode(userSolution.sourceCode, userSolution.language)
    : language;
  const activeLanguage = language ?? detectedLanguage ?? DEFAULT_VAULT_LANGUAGE;

  if (!intelligence) {
    const userLanguage = userSolution ? normalizeVaultLanguage(userSolution.language) : null;
    const originalCode =
      userSolution && userLanguage === activeLanguage
        ? userSolution.sourceCode
        : getSolutionCode(problem.slug, 'Optimal', activeLanguage);

    return {
      originalCode,
      originalLanguage: activeLanguage,
    };
  }

  const approachLabel = userSolution ? inferApproach(userSolution.sourceCode, intelligence) : 'Optimal';
  const originalApproach =
    intelligence.solutionHub.find((item) => item.label === approachLabel) ?? intelligence.solutionHub[0]!;
  
  const userIsOptimal = approachLabel === 'Optimal';
  const betterApproach = intelligence.solutionHub.find((item) => item.label === (userIsOptimal ? 'Alternative' : 'Optimal')) ?? intelligence.solutionHub[intelligence.solutionHub.length - 1]!;
  const userLanguage = userSolution ? normalizeVaultLanguage(userSolution.language) : null;

  const originalCode =
    userSolution && userLanguage === activeLanguage
      ? userSolution.sourceCode
      : getSolutionCode(problem.slug, originalApproach.label, activeLanguage);
  const betterCode = betterApproach.code ?? getSolutionCode(problem.slug, betterApproach.label, activeLanguage);

  const isBetter = checkIsBetter(
    originalApproach.timeComplexity,
    originalApproach.spaceComplexity,
    betterApproach.timeComplexity,
    betterApproach.spaceComplexity
  );

  let alternativeSolution = intelligence.alternativeSolution;
  let originalSolution = intelligence.originalSolution;

  if (!alternativeSolution) {
    const altSolType = isBetter ? 'better' : 'alternative';
    const fallbackWalkthrough = SEED_ALTERNATIVE_WALKTHROUGHS[problem.slug] || SEED_ALTERNATIVE_WALKTHROUGHS[problem.id] || 'Explain step-by-step how the alternative solution processes the example input.';
    const seedLogic = `### 1. Approach
${betterApproach.approach}

### 2. Walkthrough Example
${fallbackWalkthrough}`;

    alternativeSolution = {
      type: altSolType,
      code: betterCode || '',
      logic: seedLogic,
      steps: betterApproach.steps || [],
      timeComplexity: betterApproach.timeComplexity || 'O(N)',
      spaceComplexity: betterApproach.spaceComplexity || 'O(N)',
    };
  }

  if (!originalSolution) {
    originalSolution = {
      code: originalCode,
      logic: originalApproach.approach,
      timeComplexity: originalApproach.timeComplexity,
      spaceComplexity: originalApproach.spaceComplexity,
    };
  }

  return {
    originalCode,
    originalLanguage: activeLanguage,
    originalApproach,
    betterCode,
    betterLanguage: activeLanguage,
    betterApproach,
    betterLogicPoints: buildBetterLogicPoints(originalApproach, betterApproach, userIsOptimal),
    isBetter,
    originalSolution,
    alternativeSolution,
  };
}

export function resolveInitialLanguage(
  storedLanguage: VaultLanguage | undefined,
  importedLanguage?: string,
  importedCode?: string,
): VaultLanguage {
  if (storedLanguage) return storedLanguage;
  if (importedLanguage || importedCode) {
    return detectLanguageFromCode(importedCode ?? '', importedLanguage);
  }
  return DEFAULT_VAULT_LANGUAGE;
}
