export interface QueryGeneratorInput {
  title: string;
  difficulty: string;
  tags: string[];
  language?: string;
}

export interface QueryGeneratorResult {
  query: string;
  explanation: string;
}

interface ConceptMapping {
  display: string;
  patterns: string[];
}

const CONCEPT_PRIORITY: ConceptMapping[] = [
  { display: 'Hash Map', patterns: ['hash table', 'hash map', 'hash-table', 'hash-map'] },
  { display: 'Binary Search', patterns: ['binary search', 'binary-search'] },
  { display: 'Two Pointers', patterns: ['two pointers', 'two-pointers'] },
  { display: 'Sliding Window', patterns: ['sliding window', 'sliding-window'] },
  { display: 'Stack', patterns: ['stack'] },
  { display: 'Queue', patterns: ['queue'] },
  { display: 'Linked List', patterns: ['linked list', 'linked-list'] },
  { display: 'Binary Tree', patterns: ['binary tree', 'binary-tree'] },
  { display: 'BST', patterns: ['bst', 'binary search tree', 'binary-search-tree'] },
  { display: 'Tree', patterns: ['tree'] },
  { display: 'Priority Queue', patterns: ['priority queue', 'priority-queue', 'heap'] },
  { display: 'BFS', patterns: ['bfs', 'breadth-first search', 'breadth-first-search'] },
  { display: 'DFS', patterns: ['dfs', 'depth-first search', 'depth-first-search'] },
  { display: 'Graph', patterns: ['graph'] },
  { display: 'Dynamic Programming', patterns: ['dynamic programming', 'dynamic-programming', 'dp'] },
  { display: 'Backtracking', patterns: ['backtracking'] },
  { display: 'Greedy', patterns: ['greedy'] },
  { display: 'Sorting', patterns: ['sorting', 'sort'] },
  { display: 'Prefix Sum', patterns: ['prefix sum', 'prefix-sum'] },
  { display: 'Recursion', patterns: ['recursion'] },
  { display: 'Trie', patterns: ['trie'] },
  { display: 'Union Find', patterns: ['union find', 'union-find', 'disjoint set', 'disjoint-set'] },
  { display: 'Intervals', patterns: ['intervals'] }
];

export function buildTutorialSearchQuery(input: QueryGeneratorInput): { query: string; concept: string | null } {
  const cleanTitle = input.title.replace(/\s*\(Copy\s+#?\d+.*?\)/i, '').trim();
  const inputTags = (input.tags || []).map(t => t.toLowerCase().trim());
  const cleanLanguage = input.language && input.language.trim() ? input.language.trim() : undefined;

  let matchedConcept: string | null = null;

  // Find the highest priority concept that matches any tag on the problem
  for (const concept of CONCEPT_PRIORITY) {
    const matches = concept.patterns.some(pattern => inputTags.includes(pattern));
    if (matches) {
      matchedConcept = concept.display;
      break;
    }
  }

  const queryParts: string[] = [cleanTitle];

  if (matchedConcept) {
    // Only append concept if the title doesn't already contain it to avoid duplicates
    if (!cleanTitle.toLowerCase().includes(matchedConcept.toLowerCase())) {
      queryParts.push(matchedConcept);
    }
    queryParts.push('LeetCode');
    if (cleanLanguage) {
      queryParts.push(cleanLanguage);
    }
    queryParts.push('explained');
  } else {
    queryParts.push('LeetCode');
    if (cleanLanguage) {
      queryParts.push(cleanLanguage);
    }
    queryParts.push('tutorial');
  }

  return {
    query: queryParts.join(' '),
    concept: matchedConcept
  };
}

export function generateTutorialExplanation(concept: string | null): string {
  if (!concept) {
    return 'This tutorial explains the problem and its solution step-by-step.';
  }

  if (concept === 'Hash Map') {
    return 'This tutorial focuses on the Hash Map approach used in this problem.';
  }

  return `This tutorial explains ${concept}, the main technique used in this problem.`;
}

export function buildTutorialRecommendationRuleBased(input: QueryGeneratorInput): QueryGeneratorResult {
  const { query, concept } = buildTutorialSearchQuery(input);
  const explanation = generateTutorialExplanation(concept);

  return {
    query,
    explanation
  };
}

