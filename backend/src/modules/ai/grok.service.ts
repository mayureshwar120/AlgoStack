import { env } from '../../utils/env.js';
import { logger } from '../../utils/logger.js';
import { InternalServerError } from '../../utils/errors.js';

export interface GeneratedChallenge {
  title: string;
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  exampleInput: string;
  exampleOutput: string;
  exampleExplanation: string;
  difficulty: string;
  concept: string;
  starterCode: string;
  solutionCode: string;
  visibleTestCases: { input: string; output: string }[];
  hiddenTestCases: { input: string; output: string }[];
}

export interface ChallengeFeedback {
  passed: boolean;
  correctPoints: string;
  wrongPoints: string;
  timeComplexity: string;
  spaceComplexity: string;
  hint: string;
}

export interface RememberingQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export interface RememberingQuizParams {
  problemTitle: string;
  problemDescription?: string;
  concept?: string;
  difficulty: 'Easy' | 'Moderate' | 'Hard';
  testNumber?: number;
  excludeQuestions?: string[];
}

export class GrokService {
  private readonly apiUrl = 'https://api.groq.com/openai/v1/chat/completions';
  private readonly primaryModel = 'llama-3.3-70b-versatile';
  private readonly fallbackModel = 'llama-3.1-8b-instant';
  private readonly timeoutMs = 25000;

  private async callChatCompletion(messages: Array<{ role: string; content: string }>, jsonMode = true): Promise<string> {
    const apiKey = env.GROK_API_KEY;
    if (!apiKey) {
      throw new InternalServerError('GROK_API_KEY is not configured');
    }

    const tryModel = async (model: string): Promise<string> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages,
            response_format: jsonMode ? { type: 'json_object' } : undefined,
            temperature: 0.2,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Groq API returned HTTP ${response.status}: ${errText}`);
        }

        const data: any = await response.json();
        const content = data?.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error('Groq API returned empty content');
        }
        return content;
      } finally {
        clearTimeout(timer);
      }
    };

    try {
      return await tryModel(this.primaryModel);
    } catch (primaryError: any) {
      logger.warn(
        { error: primaryError?.message || primaryError, model: this.primaryModel },
        'Primary Grok model failed, attempting fallback model'
      );
      try {
        return await tryModel(this.fallbackModel);
      } catch (fallbackError: any) {
        logger.error(
          { error: fallbackError?.message || fallbackError, model: this.fallbackModel },
          'Grok API completion failed with both models'
        );
        throw fallbackError;
      }
    }
  }

  private cleanJson(rawText: string): string {
    let text = rawText.trim();
    if (text.startsWith('```json')) {
      text = text.substring(7);
    } else if (text.startsWith('```')) {
      text = text.substring(3);
    }
    if (text.endsWith('```')) {
      text = text.substring(0, text.length - 3);
    }
    return text.trim();
  }

  public async generateTwoSimilarChallenges(params: {
    problemTitle: string;
    problemDescription: string;
    concept: string;
    language: string;
    constraints?: string[];
  }): Promise<GeneratedChallenge[]> {
    const prompt = `You are an expert computer science tutor and algorithm designer.
Analyze the current DSA problem and its underlying logic:
Problem Title: ${params.problemTitle}
Problem Description: ${params.problemDescription}
Concept/Pattern: ${params.concept}
Target Language: ${params.language}
${params.constraints?.length ? `Constraints:\n${params.constraints.map((c) => `- ${c}`).join('\n')}` : ''}

TASK:
Generate exactly TWO distinct, completely original practice coding challenges (Challenge 1 and Challenge 2).

CRITICAL REQUIREMENTS:
1. ALGORITHMIC CONCEPT GROUNDING: Both challenges MUST test the EXACT SAME underlying algorithmic concept / logic (${params.concept}) as the current problem ("${params.problemTitle}").
   - If the concept is Binary Search, both challenges MUST require Binary Search.
   - If the concept is Stack / Parentheses, both challenges MUST require Stack / Parentheses logic.
   - If the concept is 2D Matrix / Array traversal, both challenges MUST test 2D Matrix / Array traversal.
   - DO NOT default to Two Sum or generic array problems unless the concept itself is Two Sum / Hash Map target sum.
2. DIFFICULTY: Both challenges MUST be Easy difficulty with clear, concise problem descriptions.
3. UNIQUENESS: Both challenges MUST be genuinely different from each other and from the original problem.
4. FORMAT: They must be actual algorithmic coding challenges with functions to implement, NOT multiple-choice questions.
5. METHOD SIGNATURES & LANGUAGE STANDARDS:
   - Provide clean starter code and working reference solution code in ${params.language}.
   - STARTER CODE and SOLUTION CODE for each challenge MUST have the EXACT SAME class and method signatures (same method name, same parameter names, same types).
   - Method name SHOULD BE 'solve'.
   - For C++:
     class Solution {
     public:
         <return_type> solve(<parameters>) {
             // starter code returns default value; solution code provides optimal solution
         }
     };
     Use ONLY standard modern C++ types: int, long long, double, bool, string, vector<int>, vector<long long>, vector<string>, vector<vector<int>>, vector<vector<char>>.
     NEVER use raw pointers (int*, char*), C-style arrays (int[]), or C compound literals ((int[]){...}).
   - For Python:
     class Solution:
         def solve(self, ...):
             pass
   - For Java:
     class Solution {
         public <return_type> solve(<parameters>) {
             // starter code returns default; solution code provides working solution
         }
     }
6. TEST SUITES:
   - Exactly 2 to 3 visible test cases.
   - Exactly 2 to 3 hidden test cases focused on important edge cases (e.g. boundary values, single element, negative numbers, duplicates).
   - Format test inputs strictly as parameter assignments, one per line:
     param1 = value1
     param2 = value2
     Example:
     nums = [1, 2, 3]
     target = 4
   - Format test outputs strictly as standard literals or JSON values (e.g. 3, true, false, [1, 2], [[1, 2], [3, 4]], "abc"). NEVER include variable names or assignment operators in test outputs.

Return ONLY a valid JSON object matching this schema:
{
  "challenges": [
    {
      "title": "Concise Descriptive Title for Challenge 1",
      "description": "Clear and self-contained problem statement explaining what the function must accomplish.",
      "inputFormat": "Description of the input parameters",
      "outputFormat": "Description of the expected return value",
      "constraints": ["Constraint 1", "Constraint 2"],
      "exampleInput": "nums = [1, 2, 3]\\ntarget = 4",
      "exampleOutput": "3",
      "exampleExplanation": "Brief walkthrough of the example input and output",
      "difficulty": "Easy",
      "concept": "${params.concept}",
      "starterCode": "starter code string",
      "solutionCode": "complete working solution code string",
      "visibleTestCases": [
        { "input": "param1 = ...", "output": "..." },
        { "input": "param1 = ...", "output": "..." }
      ],
      "hiddenTestCases": [
        { "input": "param1 = ...", "output": "..." },
        { "input": "param1 = ...", "output": "..." }
      ]
    },
    {
      "title": "Concise Descriptive Title for Challenge 2",
      "description": "Clear and self-contained problem statement for Challenge 2.",
      "inputFormat": "Description of the input parameters",
      "outputFormat": "Description of the expected return value",
      "constraints": ["Constraint 1", "Constraint 2"],
      "exampleInput": "...",
      "exampleOutput": "...",
      "exampleExplanation": "...",
      "difficulty": "Easy",
      "concept": "${params.concept}",
      "starterCode": "starter code string",
      "solutionCode": "complete working solution code string",
      "visibleTestCases": [
        { "input": "...", "output": "..." },
        { "input": "...", "output": "..." }
      ],
      "hiddenTestCases": [
        { "input": "...", "output": "..." },
        { "input": "...", "output": "..." }
      ]
    }
  ]
}`;

    logger.info({ problem: params.problemTitle, concept: params.concept }, 'Generating two similar challenges via Grok');

    const rawResponse = await this.callChatCompletion([
      {
        role: 'system',
        content: 'You are a DSA problem generator that outputs strictly valid JSON without markdown fences.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ]);

    const cleaned = this.cleanJson(rawResponse);
    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch (parseError) {
      logger.error({ error: parseError, raw: cleaned }, 'Failed to parse Grok challenges JSON');
      throw new InternalServerError('Failed to parse practice challenges response from AI');
    }

    const challenges: GeneratedChallenge[] = parsed?.challenges || (Array.isArray(parsed) ? parsed : null);

    if (!Array.isArray(challenges) || challenges.length < 2) {
      logger.error({ parsed }, 'Grok did not return at least 2 challenges');
      throw new InternalServerError('AI service did not return the expected 2 challenges');
    }

    const normalizeStr = (val: any): string => {
      if (typeof val !== 'string') return '';
      return val.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
    };

    return challenges.slice(0, 2).map((c, idx) => ({
      title: c.title || `Challenge ${idx + 1}`,
      description: normalizeStr(c.description || ''),
      inputFormat: normalizeStr(c.inputFormat || ''),
      outputFormat: normalizeStr(c.outputFormat || ''),
      constraints: Array.isArray(c.constraints) ? c.constraints.map(normalizeStr) : [],
      exampleInput: normalizeStr(c.exampleInput || ''),
      exampleOutput: normalizeStr(c.exampleOutput || ''),
      exampleExplanation: normalizeStr(c.exampleExplanation || ''),
      difficulty: 'Easy',
      concept: c.concept || params.concept,
      starterCode: normalizeStr(c.starterCode || ''),
      solutionCode: normalizeStr(c.solutionCode || ''),
      visibleTestCases: Array.isArray(c.visibleTestCases)
        ? c.visibleTestCases.map((tc) => ({
            input: normalizeStr(tc.input),
            output: normalizeStr(tc.output),
          }))
        : [],
      hiddenTestCases: Array.isArray(c.hiddenTestCases)
        ? c.hiddenTestCases.map((tc) => ({
            input: normalizeStr(tc.input),
            output: normalizeStr(tc.output),
          }))
        : [],
    }));
  }

  public async generateChallengeFeedback(params: {
    challengeTitle: string;
    challengeDescription: string;
    userCode: string;
    language: string;
    testResultsSummary: string;
    passedAll: boolean;
  }): Promise<ChallengeFeedback> {
    if (params.passedAll) {
      const prompt = `The user has successfully solved the following DSA coding challenge and passed all visible and hidden test cases:
Challenge Title: ${params.challengeTitle}
Challenge Description: ${params.challengeDescription}
Target Language: ${params.language}
User's Code:
${params.userCode}

Provide a brief, positive congratulatory feedback summarizing what was done well and the time and space complexity achieved.
Return ONLY a valid JSON object:
{
  "passed": true,
  "correctPoints": "1-2 sentences on what the user did correctly and how cleanly it solved the challenge",
  "wrongPoints": "None",
  "timeComplexity": "O(...) - brief complexity breakdown",
  "spaceComplexity": "O(...) - brief complexity breakdown",
  "hint": "Great job! All test cases passed successfully."
}`;

      try {
        const raw = await this.callChatCompletion([
          { role: 'system', content: 'You are an encouraging computer science tutor. Output valid JSON only.' },
          { role: 'user', content: prompt },
        ]);
        const parsed = JSON.parse(this.cleanJson(raw));
        return {
          passed: true,
          correctPoints: parsed.correctPoints || 'Your solution passed all visible and hidden test cases.',
          wrongPoints: 'None',
          timeComplexity: parsed.timeComplexity || 'O(N)',
          spaceComplexity: parsed.spaceComplexity || 'O(1)',
          hint: parsed.hint || 'Great job! All test cases passed successfully.',
        };
      } catch {
        return {
          passed: true,
          correctPoints: 'Your solution passed all visible and hidden test cases.',
          wrongPoints: 'None',
          timeComplexity: 'Optimal',
          spaceComplexity: 'Optimal',
          hint: 'Great job! All test cases passed successfully.',
        };
      }
    }

    // When tests failed
    const prompt = `You are an expert DSA tutor providing feedback on a user's code submission.
Challenge Title: ${params.challengeTitle}
Challenge Description: ${params.challengeDescription}
Language: ${params.language}

User's Submitted Code:
${params.userCode}

Test Execution Results:
${params.testResultsSummary}

CRITICAL RULES:
1. NEVER reveal, output, or hint at the complete solution code or code snippets.
2. NEVER give away the direct answer or return value.
3. Identify what is wrong with the algorithm or logic (e.g. off-by-one, missed boundary case, wrong comparison condition, unhandled empty case, incorrect loop termination).
4. Provide 1 constructive, actionable hint to guide the user to fix their own code.

Return ONLY a valid JSON object:
{
  "passed": false,
  "correctPoints": "1-2 sentences on what parts of their logic or approach are on the right track",
  "wrongPoints": "1-2 sentences explaining the specific mistake or edge case missed (without giving the code)",
  "timeComplexity": "O(...) - estimated complexity of user's current code",
  "spaceComplexity": "O(...) - estimated space complexity of user's current code",
  "hint": "1 constructive hint guiding the user on how to rethink or adjust their condition"
}`;

    try {
      const raw = await this.callChatCompletion([
        {
          role: 'system',
          content: 'You are a DSA tutor. Never provide code answers. Guide with hints only. Output valid JSON only.',
        },
        { role: 'user', content: prompt },
      ]);
      const parsed = JSON.parse(this.cleanJson(raw));
      return {
        passed: false,
        correctPoints: parsed.correctPoints || 'Your overall approach is on the right track.',
        wrongPoints: parsed.wrongPoints || 'One or more test cases did not produce the expected output.',
        timeComplexity: parsed.timeComplexity || 'N/A',
        spaceComplexity: parsed.spaceComplexity || 'N/A',
        hint: parsed.hint || 'Review your boundary conditions and edge cases carefully.',
      };
    } catch {
      return {
        passed: false,
        correctPoints: 'Your submission attempted to solve the problem.',
        wrongPoints: 'Some test cases failed or encountered an execution issue.',
        timeComplexity: 'N/A',
        spaceComplexity: 'N/A',
        hint: 'Check your handling of edge cases and boundary conditions.',
      };
    }
  }

  async generateRememberingQuiz(params: RememberingQuizParams): Promise<RememberingQuestion[]> {
    const excludeBlock =
      params.excludeQuestions && params.excludeQuestions.length > 0
        ? `
NON-REPETITION REQUIREMENT (TEST #${params.testNumber || 'ADDITIONAL'}):
The student has already completed previous tests on "${params.problemTitle}".
You MUST NOT repeat, duplicate, or rephrase ANY of the following previous questions:
${params.excludeQuestions.slice(0, 45).map((q, i) => `${i + 1}. "${q}"`).join('\n')}

Every single one of the 15 questions you generate MUST be completely fresh and unique, exploring different angles, variable states, specific dry-runs, and unaddressed constraints.
`
        : '';

    const prompt = `You are an expert DSA instructor designing an Active Recall assessment quiz for a LeetCode problem.

Problem Title: "${params.problemTitle}"
Algorithmic Concept / Topics: "${params.concept || 'General Data Structures & Algorithms'}"
Target Difficulty: "${params.difficulty}"
Problem Context:
"${params.problemDescription ? params.problemDescription.slice(0, 1500) : params.problemTitle}"
${excludeBlock}
CRITICAL INSTRUCTIONS:
1. You MUST generate EXACTLY 15 multiple-choice questions (MCQs) specifically testing deep recall and conceptual understanding of "${params.problemTitle}".
2. DO NOT default to Two Sum or generic unrelated questions unless the current problem is Two Sum. All 15 questions must be strictly grounded in "${params.problemTitle}", its logic, constraints, edge cases, data structures, and complexities.
3. Question Breakdown (15 questions total):
   - Questions 1-3: Core intuition, problem understanding, and high-level algorithmic strategy for "${params.problemTitle}".
   - Questions 4-6: Key algorithmic steps, state tracking, pointer/index updates, loop conditions, or traversal logic.
   - Questions 7-9: Boundary conditions, edge cases (empty collections, duplicates, negative numbers, single element, extreme sizes) for "${params.problemTitle}".
   - Questions 10-12: Time and space complexity trade-offs, optimal auxiliary space, and why suboptimal brute force approaches fail.
   - Questions 13-15: Common pitfalls, subtle logic bugs, off-by-one errors, or implementation traps specific to this problem.
4. Difficulty Calibration (${params.difficulty}):
   - Easy: Fundamental problem constraints, the main logic flow, and basic edge cases.
   - Moderate: State transition nuances, non-trivial test inputs, and algorithmic trade-offs.
   - Hard: Subtle invariant proofs, worst-case memory/recursion limits, complex boundary conditions, and deep optimizations.
5. Format Rules:
   - Exactly 4 options per question. One option is correct, and the other three are plausible distractors.
   - "correctAnswer" MUST be an integer 0, 1, 2, or 3 pointing to the correct option index in the "options" array.
   - "explanation" MUST be 1-2 concise, clear sentences explaining why the answer is correct and why the alternatives are incorrect.

Return ONLY a valid JSON object matching this schema:
{
  "questions": [
    {
      "id": 1,
      "question": "Question text here",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Explanation here"
    }
  ]
}`;

    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const raw = await this.callChatCompletion([
          {
            role: 'system',
            content: 'You are an expert DSA instructor creating an Active Recall Remembering Test. You output strictly valid JSON without markdown formatting.',
          },
          { role: 'user', content: prompt },
        ]);

        const cleaned = this.cleanJson(raw);
        const parsed = JSON.parse(cleaned);
        const rawList = Array.isArray(parsed) ? parsed : parsed.questions || parsed.quiz;

        if (Array.isArray(rawList)) {
          const validated: RememberingQuestion[] = [];
          for (let i = 0; i < rawList.length; i++) {
            const item = rawList[i];
            if (
              item &&
              typeof item.question === 'string' &&
              item.question.trim().length > 5 &&
              Array.isArray(item.options) &&
              item.options.length === 4 &&
              item.options.every((opt: any) => typeof opt === 'string' && opt.trim().length > 0) &&
              typeof item.correctAnswer === 'number' &&
              Number.isInteger(item.correctAnswer) &&
              item.correctAnswer >= 0 &&
              item.correctAnswer <= 3 &&
              typeof item.explanation === 'string' &&
              item.explanation.trim().length > 0
            ) {
              validated.push({
                id: validated.length + 1,
                question: item.question.trim(),
                options: item.options.map((o: string) => o.trim()),
                correctAnswer: item.correctAnswer,
                explanation: item.explanation.trim(),
              });
            }
          }

          if (validated.length >= 15) {
            return validated.slice(0, 15).map((q, idx) => ({ ...q, id: idx + 1 }));
          }

          logger.warn({ count: validated.length, attempt }, 'Grok generated fewer than 15 valid questions, retrying...');
        }
      } catch (err) {
        logger.error({ error: err, attempt }, 'Error generating remembering quiz from Grok');
      }
    }

    throw new InternalServerError(`Failed to generate 15 valid questions for "${params.problemTitle}". Please try again.`);
  }
}

export const grokService = new GrokService();

