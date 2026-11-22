export interface CandidateVideo {
  id: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  url: string;
  views?: number;
  daysAgo?: number;
}

export interface ScoringContext {
  title: string;
  difficulty: string;
  tags: string[];
  language?: string;
  concept: string | null;
}

export interface ScoredVideo extends CandidateVideo {
  relevanceScore: number;
  problemTitleScore: number;
  languageScore: number;
  popularityScore: number;
  qualityScore: number;
  recencyScore: number;
  finalScore: number;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/c\+\+/g, 'cpp')
    .replace(/c#/g, 'csharp')
    .replace(/hash\s*map/g, 'hashmap')
    .replace(/hash\s*table/g, 'hashmap')
    .replace(/binary\s*search/g, 'binarysearch')
    .replace(/two\s*pointers?/g, 'twopointers')
    .replace(/sliding\s*window/g, 'slidingwindow')
    .replace(/linked\s*list/g, 'linkedlist')
    .replace(/binary\s*tree/g, 'binarytree')
    .replace(/priority\s*queue/g, 'priorityqueue')
    .replace(/prefix\s*sum/g, 'prefixsum')
    .replace(/union\s*find/g, 'unionfind');
}

export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  const stopWords = new Set([
    'a', 'an', 'the', 'in', 'on', 'of', 'to', 'using', 'with', 'and', 'by', 
    'for', 'from', 'at', 'is', 'are', 'was', 'were', 'it', 'its', 'their', 
    'how', 'what', 'why'
  ]);
  
  return normalized
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .map(token => token.trim())
    .filter(token => token.length > 0 && !stopWords.has(token));
}

export function detectLanguage(title: string): string | null {
  const clean = title.toLowerCase();
  
  if (clean.includes('c++') || clean.includes('cpp') || clean.includes('c plus plus')) {
    return 'C++';
  }
  
  if (clean.includes('javascript') || clean.includes(' js ') || clean.endsWith(' js') || clean.includes(' js|') || clean.includes(' js/')) {
    return 'JavaScript';
  }
  if (clean.includes('java')) {
    return 'Java';
  }
  
  if (clean.includes('python') || clean.includes(' py ') || clean.endsWith(' py') || clean.includes(' py|') || clean.includes(' py/')) {
    return 'Python';
  }
  
  if (clean.includes('c programming') || clean.includes('c language')) {
    return 'C';
  }
  
  return null;
}

export function normalizeUserLanguage(lang: string | undefined): string | null {
  if (!lang) return null;
  const lower = lang.toLowerCase().trim();
  if (lower === 'c++' || lower === 'cpp' || lower === 'c plus plus') return 'C++';
  if (lower === 'java') return 'Java';
  if (lower === 'python' || lower === 'py') return 'Python';
  if (lower === 'javascript' || lower === 'js') return 'JavaScript';
  if (lower === 'c') return 'C';
  return null;
}

export function filterCandidatesByLanguage(videos: CandidateVideo[], requestedLang: string | null): CandidateVideo[] {
  if (!requestedLang) return videos;

  const compatible: CandidateVideo[] = [];
  const neutral: CandidateVideo[] = [];
  const conflicting: CandidateVideo[] = [];

  for (const video of videos) {
    const detected = detectLanguage(video.title);
    if (detected === requestedLang) {
      compatible.push(video);
    } else if (detected === null) {
      neutral.push(video);
    } else {
      conflicting.push(video);
    }
  }

  if (compatible.length > 0) {
    return [...compatible, ...neutral];
  }

  if (neutral.length > 0) {
    return neutral;
  }

  return videos;
}

export function computeLanguageRelevance(video: CandidateVideo, context: ScoringContext): number {
  if (!context.language) {
    return 15;
  }

  const requested = normalizeUserLanguage(context.language);
  if (!requested) {
    return 15;
  }

  const detected = detectLanguage(video.title);
  if (detected === requested) {
    return 15;
  }
  if (detected === null) {
    return 8;
  }
  return 0;
}

// Maps concepts to their equivalent search patterns
const CONCEPT_PATTERNS: Record<string, string[]> = {
  'Hash Map': ['hash table', 'hash map', 'hash-table', 'hash-map', 'hashmap'],
  'Binary Search': ['binary search', 'binary-search', 'binarysearch'],
  'Two Pointers': ['two pointers', 'two-pointers', 'twopointers'],
  'Sliding Window': ['sliding window', 'sliding-window', 'slidingwindow'],
  'Stack': ['stack'],
  'Queue': ['queue'],
  'Linked List': ['linked list', 'linked-list', 'linkedlist'],
  'Binary Tree': ['binary tree', 'binary-tree', 'binarytree'],
  'BST': ['bst', 'binary search tree', 'binary-search-tree', 'binarytree'],
  'Tree': ['tree'],
  'Priority Queue': ['priority queue', 'priority-queue', 'priorityqueue', 'heap'],
  'BFS': ['bfs', 'breadth-first search', 'breadth-first-search', 'breadthfirstsearch'],
  'DFS': ['dfs', 'depth-first search', 'depth-first-search', 'depthfirstsearch'],
  'Graph': ['graph'],
  'Dynamic Programming': ['dynamic programming', 'dynamic-programming', 'dp', 'dynamicprogramming'],
  'Backtracking': ['backtracking'],
  'Greedy': ['greedy'],
  'Sorting': ['sorting', 'sort'],
  'Prefix Sum': ['prefix sum', 'prefix-sum', 'prefixsum'],
  'Recursion': ['recursion'],
  'Trie': ['trie'],
  'Union Find': ['union find', 'union-find', 'unionfind', 'disjoint set', 'disjointset'],
  'Intervals': ['intervals']
};

function getConceptPatterns(concept: string): string[] {
  return CONCEPT_PATTERNS[concept] || [concept];
}

export function computeConceptRelevance(video: CandidateVideo, context: ScoringContext): number {
  if (context.concept) {
    const normTitle = normalizeText(video.title);
    const normConcept = normalizeText(context.concept);
    const patterns = getConceptPatterns(context.concept);

    const matchesConcept = normTitle.includes(normConcept) || 
                           patterns.some(pattern => normTitle.includes(normalizeText(pattern)));
    return matchesConcept ? 40 : 0;
  }

  // Fallback if no concept is matched (generic or missing tags)
  if (context.tags && context.tags.length > 0) {
    const normTitle = normalizeText(video.title);
    const hasTagMatch = context.tags.some(tag => normTitle.includes(normalizeText(tag)));
    return hasTagMatch ? 25 : 10;
  }

  return 15; // Neutral score when tags are completely missing
}

export function computeTitleRelevance(video: CandidateVideo, context: ScoringContext): number {
  const problemTokens = tokenize(context.title);
  if (problemTokens.length === 0) return 0;

  const videoTokens = tokenize(video.title);
  const videoTokenSet = new Set(videoTokens);

  let matchCount = 0;
  for (const token of problemTokens) {
    if (videoTokenSet.has(token)) {
      matchCount++;
    }
  }

  const fraction = matchCount / problemTokens.length;
  return Math.round(fraction * 25);
}

export function computeQualityScore(video: CandidateVideo): number {
  if (!video.channelName) return 2.5; // Neutral score

  const nameLower = video.channelName.toLowerCase();
  const educationalKeywords = [
    'code', 'coder', 'coding', 'programming', 'academy', 'education', 
    'learn', 'tech', 'dev', 'algorithm', 'cs', 'tutor', 'tutorial', 
    'university', 'school', 'channel', 'lecture', 'science'
  ];

  const hasKeyword = educationalKeywords.some(kw => nameLower.includes(kw));
  return hasKeyword ? 5 : 2.5;
}

export function computeRecencyScore(video: CandidateVideo): number {
  if (video.daysAgo === undefined) {
    return 2.5; // Neutral score
  }

  if (video.daysAgo <= 365) {
    return 5;
  } else if (video.daysAgo <= 1095) {
    return 4;
  } else if (video.daysAgo <= 1825) {
    return 3;
  } else {
    return 2;
  }
}

export function isExactProblemMatch(videoTitle: string, problemTitle: string): boolean {
  const targetProblemTitle = problemTitle.replace(/\s*\(Copy\s+#?\d+.*?\)/i, '').trim();
  const canonicalize = (text: string) => {
    return text
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/c\+\+/g, 'cpp')
      .replace(/[^a-z0-9\s]/g, '')
      .trim();
  };

  const cleanVideo = canonicalize(videoTitle);
  const cleanProblem = canonicalize(targetProblemTitle);

  // 1. Direct substring check of canonicalized text (no spaces)
  const videoNoSpace = cleanVideo.replace(/\s+/g, '');
  const problemNoSpace = cleanProblem.replace(/\s+/g, '');
  if (videoNoSpace.includes(problemNoSpace)) {
    return true;
  }

  // 2. Split by hyphen or colon and check the first part
  const parts = targetProblemTitle.split(/[-:]/);
  if (parts.length > 1) {
    const firstPartNoSpace = canonicalize(parts[0]).replace(/\s+/g, '');
    if (firstPartNoSpace.length >= 3 && videoNoSpace.includes(firstPartNoSpace)) {
      return true;
    }
  }

  // 3. Token-based matching for long/modified titles
  const problemTokens = tokenize(targetProblemTitle);
  if (problemTokens.length === 0) return false;

  const videoTokens = tokenize(videoTitle);
  const videoTokenSet = new Set(videoTokens);

  let matchCount = 0;
  for (const token of problemTokens) {
    if (videoTokenSet.has(token)) {
      matchCount++;
    }
  }

  const matchRatio = matchCount / problemTokens.length;
  if (matchRatio >= 0.7) {
    return true;
  }

  return false;
}

export function rankTutorialVideos(videos: CandidateVideo[], context: ScoringContext): ScoredVideo[] {
  if (videos.length === 0) return [];

  // 1. First filter out videos that are not directly about the exact problem
  const matchedVideos = videos.filter(video => isExactProblemMatch(video.title, context.title));

  if (matchedVideos.length === 0) return [];

  // 2. Filter by language compatibilities using the existing logic
  const requested = normalizeUserLanguage(context.language);
  const filteredPool = filterCandidatesByLanguage(matchedVideos, requested);
  
  if (filteredPool.length === 0) return [];

  // 3. Compute min/max views within the filtered pool for linear popularity scaling
  let minViews = Infinity;
  let maxViews = -Infinity;

  for (const v of filteredPool) {
    const views = v.views ?? 0;
    if (views < minViews) minViews = views;
    if (views > maxViews) maxViews = views;
  }

  const scoredVideos: ScoredVideo[] = filteredPool.map(video => {
    const relevanceScore = 70;

    // Linear scaling for popularity score between 0 and 30
    let popularityScore = 30;
    if (maxViews !== minViews) {
      const views = video.views ?? 0;
      popularityScore = Math.round(((views - minViews) / (maxViews - minViews)) * 30);
    }

    const finalScore = relevanceScore + popularityScore;

    return {
      ...video,
      relevanceScore,
      problemTitleScore: 0,
      languageScore: 0,
      popularityScore,
      qualityScore: 0,
      recencyScore: 0,
      finalScore
    };
  });

  // Sort candidates by finalScore in descending order
  return scoredVideos.sort((a, b) => b.finalScore - a.finalScore);
}

