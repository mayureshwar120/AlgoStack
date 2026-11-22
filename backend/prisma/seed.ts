import { prisma } from '../src/utils/prisma.js';
import { Difficulty, VaultLanguage, NoteType, CodeLanguage } from '../src/generated/prisma/enums.js';

const seedProblems = [
  {
    slug: 'two-sum',
    title: 'Two Sum',
    difficulty: Difficulty.Easy,
    description: 'Given an array of integers and a target, return indices of the two numbers that add up to target.',
    constraints: ['Exactly one valid answer exists.', 'The same element cannot be used twice.'],
    sourceUrl: 'https://leetcode.com/problems/two-sum/',
    acceptanceRate: 55.2,
    tags: ['Array', 'Hash Table'],
  },
  {
    slug: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: Difficulty.Easy,
    description: 'Determine if an input string containing brackets is valid by matching open and close pairs in order.',
    constraints: ['Input only contains bracket characters.', 'Open brackets must close in the correct order.'],
    sourceUrl: 'https://leetcode.com/problems/valid-parentheses/',
    acceptanceRate: 41.8,
    tags: ['String', 'Stack'],
  },
  {
    slug: 'binary-search',
    title: 'Binary Search',
    difficulty: Difficulty.Easy,
    description: 'Search for a target value in a sorted array in O(log n) time.',
    constraints: ['Array is sorted in ascending order.', 'Return -1 when the target is absent.'],
    sourceUrl: 'https://leetcode.com/problems/binary-search/',
    acceptanceRate: 58.9,
    tags: ['Array', 'Binary Search'],
  },
  {
    slug: 'koko-eating-bananas',
    title: 'Koko Eating Bananas',
    difficulty: Difficulty.Medium,
    description: 'Find the minimum integer eating speed that lets Koko finish all banana piles within h hours.',
    constraints: ['Speed is searched over a numeric answer range.', 'Use ceiling division for each pile.'],
    sourceUrl: 'https://leetcode.com/problems/koko-eating-bananas/',
    acceptanceRate: 48.7,
    tags: ['Array', 'Binary Search'],
  },
  {
    slug: 'number-of-islands',
    title: 'Number of Islands',
    difficulty: Difficulty.Medium,
    description: 'Count connected groups of land cells in a 2D grid surrounded by water.',
    constraints: ['Land connects horizontally or vertically.', 'Visited cells should not be counted twice.'],
    sourceUrl: 'https://leetcode.com/problems/number-of-islands/',
    acceptanceRate: 61.4,
    tags: ['Depth-First Search', 'Breadth-First Search', 'Matrix'],
  },
  {
    slug: 'remove-duplicates-from-sorted-array',
    title: 'Remove Duplicates From Sorted Array',
    difficulty: Difficulty.Easy,
    description: 'Remove duplicates from a sorted array in-place such that each unique element appears only once.',
    constraints: ['1 <= nums.length <= 3 * 10^4', '-100 <= nums[i] <= 100', 'nums is sorted in non-decreasing order.'],
    sourceUrl: 'https://leetcode.com/problems/remove-duplicates-from-sorted-array/',
    acceptanceRate: 55.3,
    tags: ['Array', 'Two Pointers'],
  },
];

async function main() {
  try {
    console.log('Seeding default problems via Prisma...');
    for (const p of seedProblems) {
      console.log(`Processing: ${p.title}`);
      
      const tagPayload = [];
      for (const tName of p.tags) {
        const tag = await prisma.tag.upsert({
          where: { name: tName },
          update: {},
          create: { name: tName },
        });
        tagPayload.push({ tagId: tag.id });
      }

      let problem = await prisma.problem.findUnique({
        where: { slug: p.slug },
      });

      if (!problem) {
        problem = await prisma.problem.create({
          data: {
            slug: p.slug,
            title: p.title,
            difficulty: p.difficulty,
            description: p.description,
            constraints: p.constraints,
            sourceUrl: p.sourceUrl,
            acceptanceRate: p.acceptanceRate,
            tags: {
              create: tagPayload
            }
          }
        });
        console.log(`Created problem: ${p.title} (ID: ${problem.id})`);
      } else {
        console.log(`Problem ${p.title} already exists. Updating/Ensuring global accessibility.`);
        await prisma.problemTag.deleteMany({
          where: { problemId: problem.id },
        });
        problem = await prisma.problem.update({
          where: { id: problem.id },
          data: {
            userId: null,
            difficulty: p.difficulty,
            description: p.description,
            constraints: p.constraints,
            sourceUrl: p.sourceUrl,
            acceptanceRate: p.acceptanceRate,
            tags: {
              create: tagPayload
            }
          }
        });
      }

      const cacheKey = `${p.slug}:v2`;
      const existingIntel = await prisma.problemIntelligence.findFirst({
        where: { problemId: problem.id },
      });

      if (!existingIntel) {
        await prisma.problemIntelligence.create({
          data: {
            problemId: problem.id,
            generatedBy: 'seed',
            cacheKey,
            coreIdeaPattern: p.tags[0] || 'General',
            coreIdeaIntuition: 'Use the primary pattern to reduce the search space and make the key invariant explicit.',
            coreIdeaKeyInsight: 'Identify the condition that lets you avoid repeating unnecessary work.',
            solutionHub: [
              {
                label: 'Brute Force',
                approach: 'Try the direct exhaustive approach first.',
                steps: ['Enumerate candidates.', 'Validate each candidate.', 'Return the first valid answer.'],
                timeComplexity: 'O(N^2) or higher',
                spaceComplexity: 'O(1)',
              },
              {
                label: 'Better',
                approach: 'Introduce the main data structure or ordering property.',
                steps: ['Track useful state.', 'Avoid repeated checks.', 'Keep correctness easy to explain.'],
                timeComplexity: 'Improved',
                spaceComplexity: 'O(N)',
              },
              {
                label: 'Optimal',
                approach: 'Use the canonical pattern for this problem.',
                steps: ['Define invariant.', 'Process each input unit once when possible.', 'Return after all constraints are satisfied.'],
                timeComplexity: 'Optimal for pattern',
                spaceComplexity: 'Pattern dependent',
              },
            ],
            commonMistakes: ['Missing edge cases.', 'Using the right pattern with unclear invariants.', 'Returning before validating all constraints.'],
            interviewTips: ['State the brute force first.', 'Name the pattern.', 'Explain why the optimal solution is correct.'],
          },
        });
        console.log(`Created intelligence cache for: ${p.title}`);
      }
    }
    console.log('Database seeding finished successfully.');
  } catch (err) {
    console.error('Error seeding database:', err);
  } finally {
    process.exit(0);
  }
}

main();
