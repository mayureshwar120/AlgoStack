import { logger } from '../../utils/logger.js';

export type CanonicalPattern =
  | 'Linked List'
  | 'Tree'
  | 'Graph'
  | 'Binary Search'
  | 'Two Pointers'
  | 'Sliding Window'
  | 'Stack'
  | 'Queue'
  | 'Heap'
  | 'Hash Map'
  | 'Dynamic Programming'
  | 'Greedy'
  | 'Backtracking'
  | 'Array'
  | 'String';

export interface ProblemSemanticInput {
  title?: string;
  slug?: string;
  tags?: string[];
  description?: string;
  constraints?: string[];
  examples?: Array<{ input?: string; output?: string; explanation?: string }> | string;
  userSolution?: string;
  intelligence?: {
    coreIdeaPattern?: string | null;
    coreIdeaIntuition?: string | null;
    coreIdeaKeyInsight?: string | null;
  } | null;
}

export interface DetectedPatternResult {
  primaryPattern: CanonicalPattern | 'Needs classification';
  secondaryPatterns: CanonicalPattern[];
  confidence: number; // 0.0 to 1.0
  reason: string;
  matchingDeckId: string;
  allScores?: Record<string, number>;
}

export const PATTERN_TO_DECK: Record<CanonicalPattern, string> = {
  'Linked List': 'linked-lists',
  'Tree': 'trees',
  'Graph': 'graphs',
  'Binary Search': 'binary-search',
  'Two Pointers': 'two-pointers',
  'Sliding Window': 'two-pointers',
  'Stack': 'stacks-queues',
  'Queue': 'stacks-queues',
  'Heap': 'arrays', // standard mapping for heap problems
  'Hash Map': 'hashmap',
  'Dynamic Programming': 'dynamic-programming',
  'Greedy': 'greedy',
  'Backtracking': 'backtracking',
  'Array': 'arrays',
  'String': 'strings',
};

const CANONICAL_PATTERNS: CanonicalPattern[] = [
  'Linked List',
  'Tree',
  'Graph',
  'Binary Search',
  'Two Pointers',
  'Sliding Window',
  'Stack',
  'Queue',
  'Heap',
  'Hash Map',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
  'Array',
  'String',
];

/**
 * Normalized tag matching rules mapping diverse tag names to canonical patterns.
 */
const TAG_MAP: Record<string, CanonicalPattern> = {
  'linked list': 'Linked List',
  'singly linked list': 'Linked List',
  'doubly-linked list': 'Linked List',
  'tree': 'Tree',
  'binary tree': 'Tree',
  'binary search tree': 'Tree',
  'bst': 'Tree',
  'trie': 'Tree',
  'graph': 'Graph',
  'breadth-first search': 'Graph',
  'bfs': 'Graph',
  'depth-first search': 'Graph',
  'dfs': 'Graph',
  'binary search': 'Binary Search',
  'two pointers': 'Two Pointers',
  'sliding window': 'Sliding Window',
  'stack': 'Stack',
  'monotonic stack': 'Stack',
  'queue': 'Queue',
  'monotonic queue': 'Queue',
  'heap (priority queue)': 'Heap',
  'heap': 'Heap',
  'priority queue': 'Heap',
  'hash table': 'Hash Map',
  'hash map': 'Hash Map',
  'hashmap': 'Hash Map',
  'hash': 'Hash Map',
  'dynamic programming': 'Dynamic Programming',
  'dp': 'Dynamic Programming',
  'greedy': 'Greedy',
  'backtracking': 'Backtracking',
  'array': 'Array',
  'string': 'String',
};

/**
 * Multi-signal problem pattern detection engine.
 *
 * Evaluates DSA problems using an 8-level signal priority hierarchy:
 * 1. Official/reliable problem tags
 * 2. Database intelligence (coreIdeaPattern, coreIdeaIntuition, coreIdeaKeyInsight)
 * 3. Problem statement / description semantics
 * 4. Constraints
 * 5. Examples (recognizes serialized inputs such as head = [...] as Linked List, NOT Array)
 * 6. User submitted solution / code
 * 7. Title semantics
 * 8. Input/output representation (weakest signal)
 */
export function detectProblemPattern(input: ProblemSemanticInput): DetectedPatternResult {
  const scores: Record<CanonicalPattern, number> = {
    'Linked List': 0,
    'Tree': 0,
    'Graph': 0,
    'Binary Search': 0,
    'Two Pointers': 0,
    'Sliding Window': 0,
    'Stack': 0,
    'Queue': 0,
    'Heap': 0,
    'Hash Map': 0,
    'Dynamic Programming': 0,
    'Greedy': 0,
    'Backtracking': 0,
    'Array': 0,
    'String': 0,
  };

  const reasons: string[] = [];

  const rawTags = input.tags || [];
  const title = (input.title || '').toLowerCase();
  const slug = (input.slug || '').toLowerCase();
  const desc = (input.description || '').toLowerCase();
  const constraints = (input.constraints || []).join(' ').toLowerCase();
  const solution = (input.userSolution || '').toLowerCase();

  let examplesText = '';
  if (typeof input.examples === 'string') {
    examplesText = input.examples.toLowerCase();
  } else if (Array.isArray(input.examples)) {
    examplesText = input.examples.map((e) => `${e.input || ''} ${e.output || ''} ${e.explanation || ''}`).join(' ').toLowerCase();
  }

  // Combine full text context
  const fullText = `${title} ${desc} ${constraints} ${examplesText}`;

  // =========================================================================
  // SIGNAL 1: OFFICIAL RELIABLE PROBLEM TAGS (Strong Weight)
  // =========================================================================
  const detectedTags: CanonicalPattern[] = [];
  for (const rawTag of rawTags) {
    const norm = rawTag.toLowerCase().trim();
    const mapped = TAG_MAP[norm];
    if (mapped) {
      detectedTags.push(mapped);
      // Give high score to algorithmic / structural tags
      if (mapped === 'Array' || mapped === 'String') {
        // Container tags receive lower baseline so algorithmic techniques take precedence
        scores[mapped] += 25;
      } else {
        scores[mapped] += 65;
        reasons.push(`Official tag "${rawTag}" matches ${mapped}`);
      }
    }
  }

  // =========================================================================
  // SIGNAL 2: DATABASE PROBLEM INTELLIGENCE
  // =========================================================================
  const intelPattern = input.intelligence?.coreIdeaPattern?.toLowerCase()?.trim() || '';
  if (intelPattern && intelPattern !== 'general') {
    for (const [key, pattern] of Object.entries(TAG_MAP)) {
      if (intelPattern === key || intelPattern.includes(key)) {
        if (pattern === 'Array' || pattern === 'String') {
          scores[pattern] += 20;
        } else {
          scores[pattern] += 45;
          reasons.push(`Database core pattern specifies "${input.intelligence?.coreIdeaPattern}"`);
        }
        break;
      }
    }
  }

  const intelText = `${input.intelligence?.coreIdeaIntuition || ''} ${input.intelligence?.coreIdeaKeyInsight || ''}`.toLowerCase();
  if (intelText.includes('linked list') || intelText.includes('listnode') || intelText.includes('next pointer')) {
    scores['Linked List'] += 25;
  }
  if (intelText.includes('binary tree') || intelText.includes('treenode') || intelText.includes('inorder')) {
    scores['Tree'] += 25;
  }
  if (intelText.includes('hash map') || intelText.includes('hash table') || intelText.includes('frequency map')) {
    scores['Hash Map'] += 25;
  }
  if (intelText.includes('two pointers') || intelText.includes('fast and slow')) {
    scores['Two Pointers'] += 25;
  }
  if (intelText.includes('binary search') || intelText.includes('logarithmic')) {
    scores['Binary Search'] += 25;
  }

  // =========================================================================
  // SIGNAL 3: PROBLEM STATEMENT & DESCRIPTION SEMANTICS
  // =========================================================================
  // Linked List semantics
  const linkedListKeywords = [
    /\b(singly[- ]linked|doubly[- ]linked|linked list)\b/g,
    /\b(listnode|node->next|head->next|\.next)\b/g,
    /\bhead of a (singly|doubly)?\s*linked list\b/g,
    /\b(reverse the list|delete node|middle of the linked list|cycle in the list)\b/g,
    /\b(dummy node|slow and fast pointer|fast and slow pointer)\b/g,
  ];
  let llMatchCount = 0;
  for (const re of linkedListKeywords) {
    if (re.test(desc) || re.test(title)) llMatchCount++;
  }
  if (llMatchCount > 0) {
    scores['Linked List'] += llMatchCount * 30;
    reasons.push(`Problem semantics operate on linked nodes and pointer manipulation`);
  }

  // Tree semantics
  const treeKeywords = [
    /\b(binary tree|root of a binary tree|binary search tree|bst)\b/g,
    /\b(treenode|left child|right child|left subtree|right subtree)\b/g,
    /\b(inorder|preorder|postorder|level order|level-order)\b/g,
    /\b(invert binary tree|maximum depth of binary tree|diameter of binary tree)\b/g,
  ];
  let treeMatchCount = 0;
  for (const re of treeKeywords) {
    if (re.test(desc) || re.test(title)) treeMatchCount++;
  }
  if (treeMatchCount > 0) {
    scores['Tree'] += treeMatchCount * 30;
    reasons.push(`Problem semantics operate on tree nodes and hierarchical traversal`);
  }

  // Graph semantics
  const graphKeywords = [
    /\b(undirected graph|directed graph|adjacency list|adjacency matrix)\b/g,
    /\b(number of islands|connected components|bipartite|topological sort)\b/g,
    /\b(clone graph|course schedule|shortest path|dijkstra)\b/g,
  ];
  let graphMatchCount = 0;
  for (const re of graphKeywords) {
    if (re.test(desc) || re.test(title)) graphMatchCount++;
  }
  if (graphMatchCount > 0) {
    scores['Graph'] += graphMatchCount * 30;
    reasons.push(`Problem semantics operate on graph vertices, edges, or connectivity`);
  }

  // Stack semantics
  const stackKeywords = [
    /\b(valid parentheses|matching brackets|monotonic stack|stack)\b/g,
    /\b(push onto|pop from|lifo|top of the stack|daily temperatures)\b/g,
    /\b(min stack|evaluate reverse polish notation)\b/g,
  ];
  let stackMatchCount = 0;
  for (const re of stackKeywords) {
    if (re.test(desc) || re.test(title)) stackMatchCount++;
  }
  if (stackMatchCount > 0) {
    scores['Stack'] += stackMatchCount * 30;
    reasons.push(`Problem semantics require LIFO stack operations`);
  }

  // Binary Search semantics
  const bsKeywords = [
    /\b(binary search|sorted array|search a sorted|in ascending order)\b/g,
    /\b(o\(log\s*n\)|logarithmic time|midpoint|search interval)\b/g,
    /\b(search in rotated sorted array|find peak element|first bad version)\b/g,
  ];
  let bsMatchCount = 0;
  for (const re of bsKeywords) {
    if (re.test(desc) || re.test(title)) bsMatchCount++;
  }
  if (bsMatchCount > 0) {
    scores['Binary Search'] += bsMatchCount * 25;
    reasons.push(`Problem specifies sorted search space and logarithmic runtime`);
  }

  // Two Pointers semantics
  const tpKeywords = [
    /\b(two pointers|left and right pointers|opposite ends|meeting in the middle)\b/g,
    /\b(container with most water|trapping rain water|3sum|two sum ii)\b/g,
    /\b(palindrome|reverse string|move zeroes|remove duplicates from sorted array)\b/g,
  ];
  let tpMatchCount = 0;
  for (const re of tpKeywords) {
    if (re.test(desc) || re.test(title)) tpMatchCount++;
  }
  if (tpMatchCount > 0) {
    scores['Two Pointers'] += tpMatchCount * 25;
    reasons.push(`Problem semantics indicate dual pointer coordination`);
  }

  // Sliding Window semantics
  const swKeywords = [
    /\b(sliding window|contiguous subarray|longest substring without repeating)\b/g,
    /\b(minimum window substring|maximum sum subarray of size|shrink the window)\b/g,
  ];
  let swMatchCount = 0;
  for (const re of swKeywords) {
    if (re.test(desc) || re.test(title)) swMatchCount++;
  }
  if (swMatchCount > 0) {
    scores['Sliding Window'] += swMatchCount * 30;
    reasons.push(`Problem semantics indicate a sliding window over contiguous elements`);
  }

  // Hash Map semantics
  const hmKeywords = [
    /\b(hash map|hash table|frequency map|count occurrences|lookup in o\(1\))\b/g,
    /\b(two sum|group anagrams|top k frequent elements|contains duplicate)\b/g,
  ];
  let hmMatchCount = 0;
  for (const re of hmKeywords) {
    if (re.test(desc) || re.test(title)) hmMatchCount++;
  }
  if (hmMatchCount > 0) {
    scores['Hash Map'] += hmMatchCount * 25;
    reasons.push(`Problem leverages key-value hashing for O(1) lookups`);
  }

  // Dynamic Programming semantics
  const dpKeywords = [
    /\b(dynamic programming|overlapping subproblems|optimal substructure)\b/g,
    /\b(climbing stairs|coin change|longest increasing subsequence|house robber)\b/g,
    /\b(memoization|tabulation|state transition)\b/g,
  ];
  let dpMatchCount = 0;
  for (const re of dpKeywords) {
    if (re.test(desc) || re.test(title)) dpMatchCount++;
  }
  if (dpMatchCount > 0) {
    scores['Dynamic Programming'] += dpMatchCount * 30;
    reasons.push(`Problem relies on optimal substructure and subproblem recurrence`);
  }

  // =========================================================================
  // SIGNAL 4: CONSTRAINTS
  // =========================================================================
  if (constraints.includes('number of nodes in the list') || constraints.includes('node.val') || constraints.includes('number of nodes in the linked list')) {
    scores['Linked List'] += 40;
    reasons.push(`Constraint specifies linked list node bounds`);
  }
  if (constraints.includes('number of nodes in the tree') || constraints.includes('tree is in the range')) {
    scores['Tree'] += 40;
    reasons.push(`Constraint specifies tree node bounds`);
  }
  if (constraints.includes('edges.length') || constraints.includes('graph[i]')) {
    scores['Graph'] += 40;
    reasons.push(`Constraint specifies graph edge/vertex bounds`);
  }
  if (constraints.includes('o(log n)') || constraints.includes('o(log(n))')) {
    scores['Binary Search'] += 30;
    reasons.push(`Runtime constraint strictly enforces O(log n)`);
  }

  // =========================================================================
  // SIGNAL 5: EXAMPLES & INPUT SERIALIZATION (CRITICAL GUARDRAILS)
  // =========================================================================
  // When an example has `head = [...]`, this is Linked List serialization!
  if (/head\s*=\s*\[/i.test(examplesText) || /head\s*=\s*\[/i.test(desc)) {
    scores['Linked List'] += 50;
    reasons.push(`Input serialization "head = [...]" is canonical Linked List format`);
  }
  // When an example has `root = [...]`, this is Tree serialization!
  if (/root\s*=\s*\[/i.test(examplesText) || /root\s*=\s*\[/i.test(desc)) {
    scores['Tree'] += 50;
    reasons.push(`Input serialization "root = [...]" is canonical Tree level-order format`);
  }
  // When an example has `edges = [...]`, this is Graph serialization!
  if (/edges\s*=\s*\[/i.test(examplesText) || /adj\s*=\s*\[/i.test(examplesText) || /edges\s*=\s*\[/i.test(desc)) {
    scores['Graph'] += 50;
    reasons.push(`Input serialization "edges = [...]" is canonical Graph format`);
  }

  // If examples have `nums = [...]` or `arr = [...]`, award Array base score ONLY
  if (/nums\s*=\s*\[/i.test(examplesText) || /arr\s*=\s*\[/i.test(examplesText) || /nums\s*=\s*\[/i.test(desc)) {
    scores['Array'] += 15;
  }

  // =========================================================================
  // SIGNAL 6: USER SUBMITTED SOLUTION / CODE
  // =========================================================================
  if (solution.length > 0) {
    if (solution.includes('listnode') || solution.includes('->next') || solution.includes('.next') || /head\s*=\s*head\.next/i.test(solution)) {
      scores['Linked List'] += 50;
      reasons.push(`User solution uses ListNode pointer manipulation`);
    }
    if (solution.includes('treenode') || solution.includes('->left') || solution.includes('->right') || solution.includes('.left') || solution.includes('.right')) {
      scores['Tree'] += 50;
      reasons.push(`User solution uses TreeNode child traversal`);
    }
    if (solution.includes('unordered_map') || solution.includes('hashmap') || solution.includes('dict()') || /map<[a-z0-9_,\s]+>/i.test(solution) || solution.includes('mapping = {')) {
      scores['Hash Map'] += 35;
      reasons.push(`User solution instantiates a Hash Map / dictionary`);
    }
    if (solution.includes('stack<') || solution.includes('stack.pop') || solution.includes('stack.push') || /stack\s*=\s*\[\]/i.test(solution)) {
      scores['Stack'] += 35;
      reasons.push(`User solution uses stack push/pop operations`);
    }
    if (solution.includes('priority_queue') || solution.includes('priorityqueue') || solution.includes('heapq')) {
      scores['Heap'] += 40;
      reasons.push(`User solution utilizes a Priority Queue / Heap`);
    }
    if ((solution.includes('left') && solution.includes('right') && solution.includes('mid')) || solution.includes('binary_search')) {
      scores['Binary Search'] += 40;
      reasons.push(`User solution executes binary search interval partitioning`);
    } else if (solution.includes('left < right') || solution.includes('i < j') || solution.includes('slow') && solution.includes('fast')) {
      scores['Two Pointers'] += 35;
      reasons.push(`User solution maintains two coordinating pointers`);
    }
    if (solution.includes('vector<vector<int>>') && (solution.includes('adj') || solution.includes('visited'))) {
      scores['Graph'] += 40;
      reasons.push(`User solution models graph adjacency and visited states`);
    }
    if (solution.includes('dp[') || solution.includes('memo[') || solution.includes('vector<int> dp(')) {
      scores['Dynamic Programming'] += 35;
      reasons.push(`User solution constructs a DP table or memoization buffer`);
    }
  }

  // =========================================================================
  // SIGNAL 7: TITLE SEMANTICS
  // =========================================================================
  if (title.includes('linked list') || title.includes('reverse list') || title.includes('middle of the linked list')) {
    scores['Linked List'] += 50;
  }
  if (title.includes('binary tree') || title.includes('invert tree') || title.includes('maximum depth of tree')) {
    scores['Tree'] += 50;
  }
  if (title.includes('binary search') || title.includes('search in rotated')) {
    scores['Binary Search'] += 50;
  }
  if (title.includes('valid parentheses')) {
    scores['Stack'] += 50;
  }
  if (title.includes('two sum') || title.includes('3sum') || title.includes('container with most water')) {
    if (title.includes('two sum')) scores['Hash Map'] += 40;
    scores['Two Pointers'] += 35;
  }
  if (title.includes('merge sorted array') || title.includes('rotate array') || title.includes('product of array except self') || title.includes('single number')) {
    scores['Array'] += 40;
  }

  // =========================================================================
  // SIGNAL 8: INPUT/OUTPUT REPRESENTATION (Default fallback)
  // =========================================================================
  // If array bracket appears anywhere without stronger semantics, add small base
  if (fullText.includes('[') && fullText.includes(']')) {
    scores['Array'] += 5;
  }

  // =========================================================================
  // CRITICAL RESOLUTION: DO NOT LET SERIALIZED ARRAY OVERRIDE STRUCTURES!
  // =========================================================================
  // If Linked List, Tree, Graph, or Stack scored significantly (> 30 points),
  // suppress any spurious "Array" dominance that came from bracketed example serialization.
  if (scores['Linked List'] >= 30) {
    scores['Array'] = Math.min(scores['Array'], scores['Linked List'] - 30);
  }
  if (scores['Tree'] >= 30) {
    scores['Array'] = Math.min(scores['Array'], scores['Tree'] - 30);
  }
  if (scores['Graph'] >= 30) {
    scores['Array'] = Math.min(scores['Array'], scores['Graph'] - 30);
  }

  // Sort patterns by score
  const sorted = Object.entries(scores)
    .map(([pat, score]) => ({ pattern: pat as CanonicalPattern, score }))
    .sort((a, b) => b.score - a.score);

  const top = sorted[0];
  const runnerUp = sorted[1];

  let primary: CanonicalPattern | 'Needs classification' = 'Needs classification';
  const secondary: CanonicalPattern[] = [];
  let confidence = 0.5;

  if (top && top.score >= 25) {
    primary = top.pattern;

    // Confidence calibration
    if (top.score >= 100) {
      confidence = Math.min(0.98, 0.85 + (top.score - runnerUp.score) / 200);
    } else if (top.score >= 60) {
      confidence = Math.min(0.92, 0.75 + (top.score - runnerUp.score) / 200);
    } else if (top.score >= 35) {
      confidence = Math.min(0.85, 0.65 + (top.score - runnerUp.score) / 200);
    } else {
      confidence = 0.60;
    }

    // Determine secondary patterns from scores
    for (let i = 1; i < sorted.length; i++) {
      const candidate = sorted[i];
      if (candidate.score >= 25 && (candidate.score >= top.score * 0.25 || candidate.score >= 35) && candidate.pattern !== primary) {
        // Only include meaningful secondaries
        secondary.push(candidate.pattern);
      }
    }

    // Also include any official tag patterns that differ from primary
    for (const tagPattern of detectedTags) {
      if (tagPattern !== primary && !secondary.includes(tagPattern)) {
        secondary.push(tagPattern);
      }
    }
  } else {
    // If scores are too low, fallback to strongest existing tag if valid
    const tagMatch = detectedTags[0];
    if (tagMatch) {
      primary = tagMatch;
      confidence = 0.55;
      reasons.push(`Fallback to existing tag "${rawTags[0]}" due to low overall signal clarity`);
    } else {
      primary = 'Needs classification';
      confidence = 0.20;
      reasons.push(`Insufficient semantic signals detected for confident pattern classification`);
    }
  }

  const matchingDeckId = primary !== 'Needs classification' ? PATTERN_TO_DECK[primary] : 'arrays';
  const reasonText = reasons.length > 0 ? reasons.slice(0, 3).join('. ') : `Classified as ${primary} from problem context.`;

  logger.info(
    {
      problem: input.slug || input.title,
      primary,
      secondary,
      confidence: Math.round(confidence * 100) / 100,
      matchingDeckId,
    },
    '[PatternDetector] Classification complete'
  );

  return {
    primaryPattern: primary,
    secondaryPatterns: secondary,
    confidence: Math.round(confidence * 100) / 100,
    reason: reasonText,
    matchingDeckId,
    allScores: scores,
  };
}

