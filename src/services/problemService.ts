import type { Note, Problem, ProblemIntelligence, ProblemStatementData, UserSolution, YouTubeVideo } from '../types/domain';
import { apiClient } from './apiClient';
import { solutionService } from './solutionService';

const PROBLEMS_KEY = 'recallhub_problems';
const NOTES_KEY = 'recallhub_notes';
const INTELLIGENCE_KEY = 'recallhub_problem_intelligence_cache';

interface ImportProblemPayload {
  url: string;
  slug: string;
  title: string;
  language: string;
  code: string;
  notes?: string;
  tags?: string[];
  difficulty: string;
  status?: 'Imported' | 'Processing' | 'Generated' | 'Failed';
}

interface ImportProblemResult {
  success: boolean;
  problemId: string;
  slug: string;
  solutionId?: string;
  isNewImport: boolean;
  auditLogId: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

function read<T>(key: string, fallback: T): T {
  let value = localStorage.getItem(key);
  if (!value) {
    const oldKey = key.replace('recallhub_', 'procode_');
    const oldValue = localStorage.getItem(oldKey);
    if (oldValue) {
      value = oldValue;
      localStorage.setItem(key, oldValue);
      localStorage.removeItem(oldKey);
    }
  }
  if (!value) {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function mapNote(row: Record<string, unknown>): Note {
  return {
    id: String(row.id),
    problemId: String(row.problem_id ?? row.problemId),
    type: (row.note_type ?? row.type ?? 'personal') as Note['type'],
    body: String(row.body ?? ''),
    createdAt: String(row.created_at ?? row.createdAt ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? row.updatedAt ?? new Date().toISOString()),
  };
}

function getHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash.toString(36);
}

function inferApproach(sourceCode: string): 'Brute Force' | 'Better' | 'Optimal' {
  const code = sourceCode.toLowerCase();
  if (/\b(for\b[\s\S]*\bfor\b|nested|o\(n\^2\))/i.test(sourceCode) || (code.includes('for') && code.split('for').length > 3)) {
    return 'Brute Force';
  }
  if (/\bsort\b|\btwo.?pointer|\bleft\b[\s\S]*\bright\b/i.test(sourceCode)) {
    return 'Better';
  }
  return 'Optimal';
}

function parseGeminiResponse(text: string) {
  // Split into Section 0, Section 1 and Section 2
  const section0Index = text.search(/SECTION\s*0/i);
  const section1Index = text.search(/SECTION\s*1/i);
  const section2Index = text.search(/Alternative\s+Approach|SECTION\s*2/i);

  let section0Text = '';
  let section1Text = text;
  let section2Text = '';

  if (section0Index !== -1 && section1Index !== -1) {
    section0Text = text.substring(section0Index, section1Index);
    if (section2Index !== -1) {
      section1Text = text.substring(section1Index, section2Index);
      section2Text = text.substring(section2Index);
    } else {
      section1Text = text.substring(section1Index);
    }
  } else if (section2Index !== -1) {
    section1Text = text.substring(0, section2Index);
    section2Text = text.substring(section2Index);
  }

  let descriptionData = undefined;
  if (section0Text) {
    const jsonMatch = section0Text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsedJson = JSON.parse(jsonMatch[0].trim());
        if (parsedJson.problemStatement && parsedJson.example) {
          descriptionData = {
            problemStatement: parsedJson.problemStatement,
            example: {
              input: parsedJson.example.input || '',
              output: parsedJson.example.output || '',
              explanation: parsedJson.example.explanation || ''
            }
          };
        }
      } catch (e) {
        console.error('Failed to parse section 0 JSON:', e);
      }
    }
  }

  // Parse Section 1 (original approach)
  let approach1 = '';
  const steps1: string[] = [];
  let timeComplexity1 = 'O(N)';
  let spaceComplexity1 = 'O(N)';

  const sections1 = [
    { name: 'understanding', pattern: /(?:Problem Understanding|Understanding)([\s\S]*?)(?=(?:###?\s*\d+[.)]|\n###?\s*(?:Approach|Example|Walkthrough Example|Complexity)|$))/i },
    { name: 'approach', pattern: /(?:Approach)([\s\S]*?)(?=(?:###?\s*\d+[.)]|\n###?\s*(?:Example|Walkthrough Example|Complexity)|$))/i },
    { name: 'example', pattern: /(?:Example|Walkthrough Example)([\s\S]*?)(?=(?:###?\s*\d+[.)]|\n###?\s*(?:Complexity)|$))/i },
    { name: 'complexity', pattern: /(?:Complexity)([\s\S]*?)$/i }
  ];

  const results1: Record<string, string> = {};
  for (const sec of sections1) {
    const match = section1Text.match(sec.pattern);
    results1[sec.name] = match ? match[1].trim() : '';
  }

  const understandingVal1 = results1['understanding'] || '';
  const approachVal1 = results1['approach'] || '';
  const lines1 = approachVal1.split('\n');
  for (const line of lines1) {
    const trimmed = line.trim();
    if (/^\d+[.)]\s+/.test(trimmed)) {
      steps1.push(trimmed.replace(/^\d+[.)]\s+/, ''));
    } else if (/^[-*+]\s+/.test(trimmed)) {
      steps1.push(trimmed.replace(/^[-*+]\s+/, ''));
    }
  }

  if (steps1.length === 0 && approachVal1) {
    const paragraphs = approachVal1.split('\n\n');
    for (const p of paragraphs) {
      const trimmed = p.trim();
      if (trimmed) steps1.push(trimmed);
    }
  }

  const exampleVal1 = results1['example'] || '';
  const complexityVal1 = results1['complexity'] || '';
  const timeMatch1 = complexityVal1.match(/(?:Time Complexity|Time):\s*([^\n\r]+)/i);
  const spaceMatch1 = complexityVal1.match(/(?:Space Complexity|Space):\s*([^\n\r]+)/i);

  if (timeMatch1) {
    timeComplexity1 = timeMatch1[1].trim().replace(/^[-*\s]+|[-*\s]+$/g, '');
  }
  if (spaceMatch1) {
    spaceComplexity1 = spaceMatch1[1].trim().replace(/^[-*\s]+|[-*\s]+$/g, '');
  }

  if (understandingVal1) {
    approach1 += `### Problem Understanding\n${understandingVal1}\n\n`;
  }
  if (approachVal1) {
    approach1 += `### Approach\n${approachVal1}\n\n`;
  }
  if (exampleVal1) {
    approach1 += `### Walkthrough Example\n${exampleVal1}`;
  }
  approach1 = approach1.trim() || 'No explanation generated.';

  // Parse Section 2 (alternative approach)
  let approach2 = '';
  const steps2: string[] = [];
  let timeComplexity2 = 'O(N)';
  let spaceComplexity2 = 'O(N)';
  let code2 = '';

  if (section2Text) {
    const sections2 = [
      { name: 'approach', pattern: /(?:Alternative Approach|Approach)([\s\S]*?)(?=(?:###?\s*\d+[.)]|\n###?\s*(?:Why Use It|Complexity|Alternative Solution Code)|$))/i },
      { name: 'whyUseIt', pattern: /(?:Why Use It)([\s\S]*?)(?=(?:###?\s*\d+[.)]|\n###?\s*(?:Complexity|Alternative Solution Code)|$))/i },
      { name: 'complexity', pattern: /(?:Complexity)([\s\S]*?)(?=(?:###?\s*\d+[.)]|\n###?\s*(?:Alternative Solution Code)|$))/i },
      { name: 'code', pattern: /(?:Alternative Solution Code)([\s\S]*?)$/i }
    ];

    const results2: Record<string, string> = {};
    for (const sec of sections2) {
      const match = section2Text.match(sec.pattern);
      results2[sec.name] = match ? match[1].trim() : '';
    }

    const approachVal2 = results2['approach'] || '';
    const lines2 = approachVal2.split('\n');
    for (const line of lines2) {
      const trimmed = line.trim();
      if (/^\d+[.)]\s+/.test(trimmed)) {
        steps2.push(trimmed.replace(/^\d+[.)]\s+/, ''));
      } else if (/^[-*+]\s+/.test(trimmed)) {
        steps2.push(trimmed.replace(/^[-*+]\s+/, ''));
      }
    }

    if (steps2.length === 0 && approachVal2) {
      const paragraphs = approachVal2.split('\n\n');
      for (const p of paragraphs) {
        const trimmed = p.trim();
        if (trimmed) steps2.push(trimmed);
      }
    }

    const whyUseItVal2 = results2['whyUseIt'] || '';
    const complexityVal2 = results2['complexity'] || '';
    const timeMatch2 = complexityVal2.match(/(?:Time Complexity|Time):\s*([^\n\r]+)/i);
    const spaceMatch2 = complexityVal2.match(/(?:Space Complexity|Space):\s*([^\n\r]+)/i);

    if (timeMatch2) {
      timeComplexity2 = timeMatch2[1].trim().replace(/^[-*\s]+|[-*\s]+$/g, '');
    }
    if (spaceMatch2) {
      spaceComplexity2 = spaceMatch2[1].trim().replace(/^[-*\s]+|[-*\s]+$/g, '');
    }

    const codeRaw = results2['code'] || '';
    const codeMatch = codeRaw.match(/```(?:typescript|cpp|python|java|javascript|c)?\s*([\s\S]*?)```/i);
    code2 = codeMatch ? codeMatch[1].trim() : '';

    if (approachVal2) {
      approach2 += `### Alternative Approach\n${approachVal2}\n\n`;
    }
    if (whyUseItVal2) {
      approach2 += `### Why Use It\n${whyUseItVal2}\n\n`;
    }
    approach2 = approach2.trim();
  }

  return {
    descriptionData,
    original: {
      approach: approach1,
      steps: steps1.length > 0 ? steps1 : ['Follow the algorithm steps.'],
      timeComplexity: timeComplexity1,
      spaceComplexity: spaceComplexity1,
    },
    better: {
      approach: approach2 || 'An alternative approach is ready for analysis.',
      steps: steps2.length > 0 ? steps2 : ['Explore different invariants.'],
      timeComplexity: timeComplexity2,
      spaceComplexity: spaceComplexity2,
      code: code2 || undefined,
    }
  };
}

const SEEDED_PROBLEM_EXAMPLES: Record<string, { input: string; output: string; explanation: string }> = {
  'two-sum': {
    input: 'nums = [2,7,11,15], target = 9',
    output: '[0,1]',
    explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].'
  },
  'valid-parentheses': {
    input: 's = "()"',
    output: 'true',
    explanation: 'The brackets close in the correct order and match corresponding types.'
  },
  'binary-search': {
    input: 'nums = [-1,0,3,5,9,12], target = 9',
    output: '4',
    explanation: '9 exists in nums and its index is 4.'
  },
  'koko-eating-bananas': {
    input: 'piles = [3,6,7,11], h = 8',
    output: '4',
    explanation: 'At speed 4, Koko eats all bananas in 8 hours.'
  },
  'number-of-islands': {
    input: 'grid = [\n  ["1","1","0"],\n  ["1","1","0"],\n  ["0","0","0"]\n]',
    output: '1',
    explanation: 'There is only one island formed by connected 1s.'
  }
};

export const problemService = {
  async importProblem(payload: ImportProblemPayload): Promise<ImportProblemResult> {
    const res = await apiClient<ApiResponse<ImportProblemResult>>('/problems/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return res.data;
  },

  async listProblems(): Promise<Problem[]> {
    try {
      const response = await apiClient<ApiResponse<Problem[]>>('/problems');
      return response.data;
    } catch (error) {
      console.warn('Failed to fetch problems from backend, falling back to local storage:', error);
      const problems = read<Problem[]>(PROBLEMS_KEY, []);
      const solutions = read<UserSolution[]>('recallhub_user_solutions', []);
      
      const resultList: Problem[] = [];
      for (const problem of problems) {
        const problemSolutions = solutions.filter((s) => s.problemId === problem.id);
        if (problemSolutions.length === 0) {
          resultList.push(problem);
        } else {
          problemSolutions.forEach((solution, index) => {
            const langLabel = solution.language === 'Cpp' || solution.language === 'C++' ? 'C++' : solution.language;
            resultList.push({
              ...problem,
              id: solution.id,
              title: `${problem.title} (Copy #${index + 1} - ${langLabel})`,
            });
          });
        }
      }
      return resultList;
    }
  },

  async getProblem(id: string): Promise<Problem | undefined> {
    const problems = await this.listProblems();
    return problems.find((problem) => problem.id === id || problem.slug === id);
  },

  async listNotes(problemId: string): Promise<Note[]> {
    try {
      const response = await apiClient<ApiResponse<Array<Record<string, unknown>>>>(`/problems/${problemId}/notes`);
      return response.data.map(mapNote);
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return read<Note[]>(NOTES_KEY, []).filter((note) => note.problemId === problemId);
    }
  },

  async saveNote(problemId: string, type: Note['type'], body: string): Promise<Note> {
    try {
      const res = await apiClient<ApiResponse<Record<string, unknown>>>(`/problems/${problemId}/notes`, {
        method: 'POST',
        body: JSON.stringify({ type, body }),
      });
      return mapNote(res.data);
    } catch {
      const notes = read<Note[]>(NOTES_KEY, []);
      const now = new Date().toISOString();
      const existing = notes.find((note) => note.problemId === problemId && note.type === type);
      const nextNote = existing
        ? { ...existing, body, updatedAt: now }
        : { id: crypto.randomUUID(), problemId, type, body, createdAt: now, updatedAt: now };
      write(
        NOTES_KEY,
        existing ? notes.map((note) => (note.id === existing.id ? nextNote : note)) : [nextNote, ...notes],
      );
      return nextNote;
    }
  },

  async getProblemIntelligence(problem: Problem, userSolution?: UserSolution): Promise<ProblemIntelligence> {
    const solution = userSolution !== undefined ? userSolution : await solutionService.getSolution(problem.id, problem.slug);
    const solutionHash = solution ? getHash(solution.sourceCode) : 'no_code';
    const cacheKey = `${problem.slug}:hash_${solutionHash}`;

    const cached = read<ProblemIntelligence[]>(INTELLIGENCE_KEY, []);
    const cachedIntel = cached.find((item) => (item.problemId === problem.id || item.problemId === problem.slug) && item.cacheKey === cacheKey);
    if (cachedIntel) {
      // Prevent stale/wrong cached intelligence: if cached content clearly belongs to another problem 
      // (especially Two Sum appearing for a different problem), ignore that cache and regenerate.
      const isTwoSum = problem.id === 'two-sum' || problem.slug === 'two-sum';
      const intelStr = JSON.stringify(cachedIntel).toLowerCase();
      const isMismatched = !isTwoSum && (intelStr.includes('two sum') || intelStr.includes('twosum'));
      if (!isMismatched && cachedIntel.alternativeSolution && cachedIntel.alternativeSolution.code) {
        return cachedIntel;
      }
    }

    return this.regenerateProblemIntelligence(problem, solution, cacheKey);
  },

  async regenerateProblemIntelligence(
    problem: Problem,
    userSolution?: UserSolution,
    cacheKey?: string
  ): Promise<ProblemIntelligence> {
    const code = userSolution ? userSolution.sourceCode : '';
    const language = userSolution ? userSolution.language : 'Python';
    const solutionHash = userSolution ? getHash(userSolution.sourceCode) : 'no_code';
    const finalCacheKey = cacheKey ?? `${problem.slug}:hash_${solutionHash}`;

    try {
      // Fetch full problem statement to supply description, constraints, and the exact Example 1
      let descriptionText = problem.description;
      let constraintsList = problem.constraints || [];
      let exampleText = '';

      try {
        const stmt = await this.getProblemStatement(problem);
        if (stmt.description) descriptionText = stmt.description;
        if (stmt.constraints && stmt.constraints.length > 0) constraintsList = stmt.constraints;
        if (stmt.example && (stmt.example.input || stmt.example.output)) {
          exampleText = `Example 1:\nInput: ${stmt.example.input}\nOutput: ${stmt.example.output}${stmt.example.explanation ? `\nExplanation: ${stmt.example.explanation}` : ''}`;
        }
      } catch {
        // fallback
      }

      if (!exampleText) {
        const seedEx = SEEDED_PROBLEM_EXAMPLES[problem.slug] || SEEDED_PROBLEM_EXAMPLES[problem.id];
        if (seedEx) {
          exampleText = `Example 1:\nInput: ${seedEx.input}\nOutput: ${seedEx.output}${seedEx.explanation ? `\nExplanation: ${seedEx.explanation}` : ''}`;
        }
      }

      const problemPayload = `Title: ${problem.title}

Description:
${descriptionText}

${exampleText ? `${exampleText}\n\n` : ''}Constraints:
${constraintsList.length > 0 ? constraintsList.join('\n') : 'None'}`;

      const res = await apiClient<{
        success: boolean;
        originalSolution: {
          approach: string;
          steps: string[];
          timeComplexity: string;
          spaceComplexity: string;
        };
        alternativeSolution: {
          type: 'better' | 'alternative' | 'none';
          code: string;
          logic: string;
          steps: string[];
          timeComplexity: string;
          spaceComplexity: string;
        };
      }>('/ai/test', {
        method: 'POST',
        body: JSON.stringify({
          problem: problemPayload,
          language: language,
          sourceCode: code,
        }),
      });

      if (!res.success) {
        throw new Error('Failed to generate AI logic');
      }

      const approachLabel = userSolution ? inferApproach(userSolution.sourceCode) : 'Optimal';
      const betterLabel = res.alternativeSolution.type === 'better' ? 'Optimal' : 'Alternative';

      const generated: ProblemIntelligence = {
        problemId: problem.id,
        generatedBy: 'ai',
        generatedAt: new Date().toISOString(),
        cacheKey: finalCacheKey,
        stale: false,
        coreIdea: {
          mainPattern: problem.tags?.[0] || 'General',
          intuition: res.originalSolution.approach.substring(0, 150) + '...',
          keyInsight: res.originalSolution.approach.substring(150, 300) + '...',
        },
        solutionHub: [
          {
            label: approachLabel,
            approach: res.originalSolution.approach,
            steps: res.originalSolution.steps,
            timeComplexity: res.originalSolution.timeComplexity,
            spaceComplexity: res.originalSolution.spaceComplexity,
          },
          {
            label: betterLabel,
            approach: res.alternativeSolution.logic,
            steps: res.alternativeSolution.steps || [],
            timeComplexity: res.alternativeSolution.timeComplexity,
            spaceComplexity: res.alternativeSolution.spaceComplexity,
            code: res.alternativeSolution.code,
          }
        ],
        commonMistakes: [],
        interviewTips: [],
        descriptionData: undefined,
        originalSolution: {
          code: code,
          logic: res.originalSolution.approach,
          timeComplexity: res.originalSolution.timeComplexity,
          spaceComplexity: res.originalSolution.spaceComplexity,
        },
        alternativeSolution: res.alternativeSolution,
      };

      const cached = read<ProblemIntelligence[]>(INTELLIGENCE_KEY, []);
      write(INTELLIGENCE_KEY, [
        generated,
        ...cached.filter((item) => !(item.problemId === problem.id && item.cacheKey === finalCacheKey))
      ]);

      return generated;
    } catch (error) {
      console.error('Error generating problem intelligence:', error);
      throw error;
    }
  },

  async getProblemStatement(problemOrSlug: Problem | string): Promise<ProblemStatementData> {
    const slug = typeof problemOrSlug === 'string' ? problemOrSlug : (problemOrSlug.slug || problemOrSlug.id);
    const problemId = typeof problemOrSlug === 'string' ? problemOrSlug : problemOrSlug.id;

    // Check localStorage cache first
    const cached = read<ProblemIntelligence[]>(INTELLIGENCE_KEY, []);
    const cachedIntel = cached.find((item) => (item.problemId === problemId || item.cacheKey.startsWith(`${slug}:`)) && item.descriptionData);
    if (cachedIntel?.descriptionData) {
      return {
        title: typeof problemOrSlug === 'object' ? problemOrSlug.title : slug,
        difficulty: typeof problemOrSlug === 'object' ? problemOrSlug.difficulty : 'Easy',
        description: cachedIntel.descriptionData.problemStatement,
        constraints: cachedIntel.descriptionData.constraints || (typeof problemOrSlug === 'object' ? problemOrSlug.constraints : []),
        example: cachedIntel.descriptionData.example,
        sourceUrl: typeof problemOrSlug === 'object' ? problemOrSlug.sourceUrl : `https://leetcode.com/problems/${slug}/`,
      };
    }

    // Call deterministic backend endpoint GET /problems/:slug/problem-statement
    const res = await apiClient<ApiResponse<ProblemStatementData>>(`/problems/${slug}/problem-statement`);

    if (!res.success || !res.data) {
      throw new Error('Failed to retrieve problem statement');
    }

    const statementData = res.data;
    const descriptionData = {
      problemStatement: statementData.description,
      constraints: statementData.constraints,
      example: statementData.example,
    };

    const existingIndex = cached.findIndex((item) => item.problemId === problemId);
    if (existingIndex !== -1) {
      const updated = {
        ...cached[existingIndex],
        descriptionData,
      };
      const nextCached = [...cached];
      nextCached[existingIndex] = updated;
      write(INTELLIGENCE_KEY, nextCached);
    } else {
      const generated: ProblemIntelligence = {
        problemId: problemId,
        generatedBy: 'seed',
        generatedAt: new Date().toISOString(),
        cacheKey: `${slug}:statement`,
        stale: false,
        coreIdea: {
          mainPattern: 'General',
          intuition: '',
          keyInsight: '',
        },
        solutionHub: [],
        commonMistakes: [],
        interviewTips: [],
        descriptionData,
      };
      write(INTELLIGENCE_KEY, [generated, ...cached]);
    }

    return statementData;
  },

  async getRecommendedTutorial(
    problem: Problem,
    userSolution?: { sourceCode: string; language: string } | null
  ): Promise<YouTubeVideo & { explanation: string }> {
    const cached = read<ProblemIntelligence[]>(INTELLIGENCE_KEY, []);
    const cachedIntel = cached.find((item) => item.problemId === problem.id);
    
    if (cachedIntel?.recommendedTutorial) {
      return cachedIntel.recommendedTutorial;
    }

    // Fallback for problems that have youtubeVideos array but no recommendedTutorial field
    if (cachedIntel?.youtubeVideos && cachedIntel.youtubeVideos.length > 0) {
      const firstVideo = cachedIntel.youtubeVideos[0];
      return {
        ...firstVideo,
        explanation: 'A highly rated video tutorial explaining this problem step-by-step.',
      };
    }

    const res = await apiClient<{
      success: boolean;
      tutorial: YouTubeVideo & { explanation: string };
    }>('/ai/recommend-tutorial', {
      method: 'POST',
      body: JSON.stringify({
        title: problem.title,
        difficulty: problem.difficulty,
        tags: problem.tags || [],
        language: userSolution?.language || undefined,
      }),
    });

    if (!res.success || !res.tutorial) {
      throw new Error('Failed to find recommended tutorial');
    }

    const recommendedTutorial = res.tutorial;

    const existingIndex = cached.findIndex((item) => item.problemId === problem.id);
    if (existingIndex !== -1) {
      const updated = {
        ...cached[existingIndex],
        recommendedTutorial,
      };
      const nextCached = [...cached];
      nextCached[existingIndex] = updated;
      write(INTELLIGENCE_KEY, nextCached);
    } else {
      const generated: ProblemIntelligence = {
        problemId: problem.id,
        generatedBy: 'ai',
        generatedAt: new Date().toISOString(),
        cacheKey: `${problem.slug}:hash_no_code`,
        stale: false,
        coreIdea: {
          mainPattern: problem.tags?.[0] || 'General',
          intuition: '',
          keyInsight: '',
        },
        solutionHub: [],
        commonMistakes: [],
        interviewTips: [],
        recommendedTutorial,
      };
      write(INTELLIGENCE_KEY, [generated, ...cached]);
    }

    return recommendedTutorial;
  },

  async upsertProblem(problem: Problem): Promise<Problem> {
    const problems = read<Problem[]>(PROBLEMS_KEY, []);
    const existingIndex = problems.findIndex((p) => p.id === problem.id || p.slug === problem.slug);
    
    let nextProblems: Problem[];
    if (existingIndex !== -1) {
      nextProblems = [...problems];
      nextProblems[existingIndex] = { ...problems[existingIndex], ...problem };
    } else {
      nextProblems = [problem, ...problems];
    }
    
    write(PROBLEMS_KEY, nextProblems);
    return problem;
  },

  async upsertIntelligence(intelligence: ProblemIntelligence): Promise<ProblemIntelligence> {
    const cached = read<ProblemIntelligence[]>(INTELLIGENCE_KEY, []);
    const filtered = cached.filter((item) => item.problemId !== intelligence.problemId);
    const next = [intelligence, ...filtered];
    write(INTELLIGENCE_KEY, next);
    return intelligence;
  },

  async logRecommendationEvent(payload: {
    problemId: string;
    videoId: string;
    eventType: 'IMPRESSION' | 'OPEN' | 'WATCH_START' | 'WATCH_COMPLETE' | 'SKIP';
    scoreAtRecommendation?: number;
    positionAtRecommendation?: number;
    query?: string;
  }): Promise<void> {
    try {
      await apiClient('/recommendations/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.warn('Failed to log recommendation event:', err);
    }
  },
};
