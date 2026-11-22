import { detectProblemPattern } from '../src/modules/problems/patternDetector.js';
import { FlashcardsService } from '../src/modules/flashcards/flashcards.service.js';
import { prisma } from '../src/utils/prisma.js';

async function runTests() {
  console.log('=================================================================');
  console.log('ALGOSTACK — PATTERN DETECTION VERIFICATION SUITE');
  console.log('=================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string, details?: any) {
    total++;
    if (condition) {
      console.log(`[PASS] ${testName}`);
      if (details) console.log('       ', JSON.stringify(details));
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      if (details) console.error('       ', JSON.stringify(details));
    }
  }

  // -----------------------------------------------------------------
  // SECTION 11 — MANDATORY TEST CASES
  // -----------------------------------------------------------------

  console.log('--- SECTION 11 TEST CASES ---');

  // TEST 1: Linked List problem with array input
  const test1 = detectProblemPattern({
    title: 'Reverse Linked List',
    slug: 'reverse-linked-list',
    tags: ['Linked List'],
    description: 'Given the head of a singly linked list, reverse the list, and return the reversed list.',
    constraints: ['The number of nodes in the list is the range [0, 5000].', '-5000 <= Node.val <= 5000'],
    examples: 'Input: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]',
    userSolution: 'class Solution {\npublic:\n    ListNode* reverseList(ListNode* head) {\n        ListNode* prev = nullptr;\n        ListNode* curr = head;\n        while (curr != nullptr) {\n            ListNode* nextTemp = curr->next;\n            curr->next = prev;\n            prev = curr;\n            curr = nextTemp;\n        }\n        return prev;\n    }\n};',
  });
  assert(
    test1.primaryPattern === 'Linked List' && test1.matchingDeckId === 'linked-lists' && test1.confidence >= 0.8,
    'TEST 1: Linked List problem with array input ([1,2,3,4,5]) detected as Linked List (NOT Array)',
    { primary: test1.primaryPattern, deck: test1.matchingDeckId, confidence: test1.confidence, reason: test1.reason }
  );

  // TEST 2: Tree problem with array / level-order input
  const test2 = detectProblemPattern({
    title: 'Maximum Depth of Binary Tree',
    slug: 'maximum-depth-of-binary-tree',
    tags: ['Tree', 'Binary Tree'],
    description: 'Given the root of a binary tree, return its maximum depth.',
    constraints: ['The number of nodes in the tree is in the range [0, 10^4].'],
    examples: 'Input: root = [3,9,20,null,null,15,7]\nOutput: 3',
    userSolution: 'class Solution {\npublic:\n    int maxDepth(TreeNode* root) {\n        if (!root) return 0;\n        return 1 + max(maxDepth(root->left), maxDepth(root->right));\n    }\n};',
  });
  assert(
    test2.primaryPattern === 'Tree' && test2.matchingDeckId === 'trees' && test2.confidence >= 0.8,
    'TEST 2: Tree problem with level-order array input ([3,9,20,null...]) detected as Tree (NOT Array)',
    { primary: test2.primaryPattern, deck: test2.matchingDeckId, confidence: test2.confidence, reason: test2.reason }
  );

  // TEST 3: Graph problem with adjacency matrix/array input
  const test3 = detectProblemPattern({
    title: 'Clone Graph',
    slug: 'clone-graph',
    tags: ['Hash Table', 'Breadth-First Search', 'Graph'],
    description: 'Given a reference of a node in a connected undirected graph, return a deep copy (clone) of the graph.',
    constraints: ['The number of nodes in the graph is in the range [0, 100].'],
    examples: 'Input: adjList = [[2,4],[1,3],[2,4],[1,3]]\nOutput: [[2,4],[1,3],[2,4],[1,3]]',
    userSolution: 'class Solution {\npublic:\n    Node* cloneGraph(Node* node) {\n        if (!node) return nullptr;\n        unordered_map<Node*, Node*> visited;\n        // DFS traversal\n    }\n};',
  });
  assert(
    test3.primaryPattern === 'Graph' && test3.matchingDeckId === 'graphs',
    'TEST 3: Graph problem with adjacency list array input detected as Graph (NOT Array)',
    { primary: test3.primaryPattern, deck: test3.matchingDeckId, secondary: test3.secondaryPatterns }
  );

  // TEST 4: True Array problem
  const test4 = detectProblemPattern({
    title: 'Rotate Array',
    slug: 'rotate-array',
    tags: ['Array', 'Math'],
    description: 'Given an integer array nums, rotate the array to the right by k steps, where k is non-negative.',
    constraints: ['1 <= nums.length <= 10^5', '-2^31 <= nums[i] <= 2^31 - 1'],
    examples: 'Input: nums = [1,2,3,4,5,6,7], k = 3\nOutput: [5,6,7,1,2,3,4]',
    userSolution: 'class Solution {\npublic:\n    void rotate(vector<int>& nums, int k) {\n        k %= nums.size();\n        reverse(nums.begin(), nums.end());\n        reverse(nums.begin(), nums.begin() + k);\n        reverse(nums.begin() + k, nums.end());\n    }\n};',
  });
  assert(
    test4.primaryPattern === 'Array' && test4.matchingDeckId === 'arrays',
    'TEST 4: True Array problem correctly classified as Array',
    { primary: test4.primaryPattern, deck: test4.matchingDeckId }
  );

  // TEST 5: Hash Map problem whose input is an array
  const test5 = detectProblemPattern({
    title: 'Two Sum',
    slug: 'two-sum',
    tags: ['Array', 'Hash Table'],
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9'],
    examples: 'Input: nums = [2,7,11,15], target = 9\nOutput: [0,1]',
    userSolution: 'class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        unordered_map<int, int> numMap;\n        for (int i = 0; i < nums.size(); i++) {\n            int complement = target - nums[i];\n            if (numMap.count(complement)) return {numMap[complement], i};\n            numMap[nums[i]] = i;\n        }\n        return {};\n    }\n};',
  });
  assert(
    test5.primaryPattern === 'Hash Map' && test5.secondaryPatterns.includes('Array'),
    'TEST 5: Hash Map problem with array input detected as Hash Map as primary, Array as secondary',
    { primary: test5.primaryPattern, secondary: test5.secondaryPatterns, deck: test5.matchingDeckId }
  );

  // TEST 6: Two Pointers problem using an array
  const test6 = detectProblemPattern({
    title: 'Container With Most Water',
    slug: 'container-with-most-water',
    tags: ['Array', 'Two Pointers', 'Greedy'],
    description: 'You are given an integer array height of length n. Find two lines that together with the x-axis form a container, such that the container contains the most water.',
    constraints: ['n == height.length', '2 <= n <= 10^5'],
    examples: 'Input: height = [1,8,6,2,5,4,8,3,7]\nOutput: 49',
    userSolution: 'class Solution {\npublic:\n    int maxArea(vector<int>& height) {\n        int left = 0, right = height.size() - 1, maxA = 0;\n        while (left < right) {\n            maxA = max(maxA, min(height[left], height[right]) * (right - left));\n            if (height[left] < height[right]) left++;\n            else right--;\n        }\n        return maxA;\n    }\n};',
  });
  assert(
    test6.primaryPattern === 'Two Pointers' && test6.matchingDeckId === 'two-pointers',
    'TEST 6: Two Pointers problem using array detected as Two Pointers primary (NOT Array)',
    { primary: test6.primaryPattern, deck: test6.matchingDeckId }
  );

  // TEST 7: Problem with multiple patterns
  const test7 = detectProblemPattern({
    title: 'Linked List Cycle',
    slug: 'linked-list-cycle',
    tags: ['Hash Table', 'Linked List', 'Two Pointers'],
    description: 'Given head, the head of a linked list, determine if the linked list has a cycle in it using two pointers.',
    constraints: ['The number of the nodes in the list is in the range [0, 10^4].'],
    examples: 'Input: head = [3,2,0,-4], pos = 1\nOutput: true',
    userSolution: 'class Solution {\npublic:\n    bool hasCycle(ListNode *head) {\n        ListNode *slow = head, *fast = head;\n        while (fast && fast->next) {\n            slow = slow->next;\n            fast = fast->next->next;\n            if (slow == fast) return true;\n        }\n        return false;\n    }\n};',
  });
  assert(
    test7.primaryPattern === 'Linked List' && test7.secondaryPatterns.includes('Two Pointers'),
    'TEST 7: Multi-pattern problem detected as Linked List primary + Two Pointers secondary (NOT collapsed to Array)',
    { primary: test7.primaryPattern, secondary: test7.secondaryPatterns, deck: test7.matchingDeckId }
  );

  console.log('\n--- REAL DATABASE PROBLEMS TEST ---');

  // TEST 8: Real database problem 'reverse-linked-list' (which currently has empty tags in DB)
  const dbProblemLL = await prisma.problem.findUnique({
    where: { slug: 'reverse-linked-list' },
    include: { tags: { include: { tag: true } }, intelligence: true, solutions: true },
  });
  if (dbProblemLL) {
    const detectedDB = detectProblemPattern({
      title: dbProblemLL.title,
      slug: dbProblemLL.slug,
      tags: dbProblemLL.tags.map((t) => t.tag.name),
      description: dbProblemLL.description,
      constraints: dbProblemLL.constraints,
      userSolution: dbProblemLL.solutions[0]?.sourceCode,
      intelligence: dbProblemLL.intelligence,
    });
    assert(
      detectedDB.primaryPattern === 'Linked List' && detectedDB.matchingDeckId === 'linked-lists',
      'TEST 8: Real DB problem "reverse-linked-list" detected as Linked List despite 0 tags in DB',
      { primary: detectedDB.primaryPattern, deck: detectedDB.matchingDeckId, confidence: detectedDB.confidence }
    );
  } else {
    console.log('[SKIP] TEST 8: reverse-linked-list not in DB');
  }

  // TEST 9: Real database problem 'binary-search' (which had tags: ['Array', 'Binary Search'])
  const dbProblemBS = await prisma.problem.findUnique({
    where: { slug: 'binary-search' },
    include: { tags: { include: { tag: true } }, intelligence: true, solutions: true },
  });
  if (dbProblemBS) {
    const detectedBS = detectProblemPattern({
      title: dbProblemBS.title,
      slug: dbProblemBS.slug,
      tags: dbProblemBS.tags.map((t) => t.tag.name),
      description: dbProblemBS.description,
      constraints: dbProblemBS.constraints,
      intelligence: dbProblemBS.intelligence,
    });
    assert(
      detectedBS.primaryPattern === 'Binary Search' && detectedBS.matchingDeckId === 'binary-search',
      'TEST 9: Real DB problem "binary-search" detected as Binary Search (NOT Array)',
      { primary: detectedBS.primaryPattern, deck: detectedBS.matchingDeckId, confidence: detectedBS.confidence }
    );
  } else {
    console.log('[SKIP] TEST 9: binary-search not in DB');
  }

  // TEST 10: Real database problem 'valid-parentheses' (which had tags: ['String', 'Stack'])
  const dbProblemVP = await prisma.problem.findUnique({
    where: { slug: 'valid-parentheses' },
    include: { tags: { include: { tag: true } }, intelligence: true, solutions: true },
  });
  if (dbProblemVP) {
    const detectedVP = detectProblemPattern({
      title: dbProblemVP.title,
      slug: dbProblemVP.slug,
      tags: dbProblemVP.tags.map((t) => t.tag.name),
      description: dbProblemVP.description,
      constraints: dbProblemVP.constraints,
      userSolution: dbProblemVP.solutions[0]?.sourceCode,
      intelligence: dbProblemVP.intelligence,
    });
    assert(
      detectedVP.primaryPattern === 'Stack' && detectedVP.matchingDeckId === 'stacks-queues',
      'TEST 10: Real DB problem "valid-parentheses" detected as Stack (NOT String)',
      { primary: detectedVP.primaryPattern, deck: detectedVP.matchingDeckId, confidence: detectedVP.confidence }
    );
  } else {
    console.log('[SKIP] TEST 10: valid-parentheses not in DB');
  }

  console.log('\n--- FLASHCARDS SERVICE INTEGRATION ---');

  const flashcardsService = new FlashcardsService();

  // Test matchDecksForProblem for Linked List
  const matchedDecksLL = flashcardsService.matchDecksForProblem([], undefined, {
    title: 'Reverse Linked List',
    slug: 'reverse-linked-list',
    description: 'Given the head of a singly linked list, reverse the list.',
  });
  assert(
    matchedDecksLL[0] === 'linked-lists',
    'TEST 11: FlashcardsService matchDecksForProblem resolves "linked-lists" as primary deck for Reverse Linked List',
    { matchedDecks: matchedDecksLL }
  );

  // Test matchDecksForProblem for Binary Search
  const matchedDecksBS = flashcardsService.matchDecksForProblem(['Array', 'Binary Search'], 'Array', {
    title: 'Binary Search',
    slug: 'binary-search',
    description: 'Given an array of integers nums which is sorted in ascending order, search target in O(log n).',
  });
  assert(
    matchedDecksBS[0] === 'binary-search',
    'TEST 12: FlashcardsService matchDecksForProblem resolves "binary-search" as primary deck despite Array tag',
    { matchedDecks: matchedDecksBS }
  );

  // Verify existing flashcards in DB are intact
  const cardCount = await prisma.flashcard.count();
  assert(cardCount > 0, `TEST 13: Existing Flashcards in PostgreSQL preserved (${cardCount} cards found in DB)`);

  console.log('\n=================================================================');
  console.log(`VERIFICATION SUMMARY: ${passed} / ${total} TESTS PASSED`);
  console.log('=================================================================\n');

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests().catch((e) => {
  console.error('Test execution error:', e);
  process.exit(1);
}).finally(() => {
  prisma.$disconnect();
});
