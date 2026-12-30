import { GoogleGenAI } from '@google/genai';
import { env } from '../../utils/env.js';
import { logger } from '../../utils/logger.js';
import { InternalServerError, ServiceUnavailableError } from '../../utils/errors.js';
import { CandidateVideo } from './videoScorer.js';

/**
 * Robustly parses a JSON response from Gemini.
 * 1. Try to extract JSON from a ```json ... ``` fenced block.
 * 2. If no fenced block exists (or parsing it fails), try to parse the entire trimmed response directly.
 * 3. If that fails, locate the first '{' and the last '}' and attempt to parse that substring.
 * 4. If all fail, throw a clear error.
 */
/**
 * Robustly parses a JSON response from Gemini.
 * 1. Try to extract JSON from a ```json ... ``` or ``` ... ``` fenced block.
 * 2. Try parsing the entire trimmed response directly.
 * 3. Locate the outermost '{' and '}' bounds and attempt to parse that substring.
 * 4. Clean trailing commas in arrays/objects if initial parsing fails.
 * 5. Safely handle unescaped control characters/newlines inside strings.
 */
export function parseGeminiJsonResponse(text: string): any {
  if (!text || !text.trim()) {
    throw new Error('Gemini response is empty');
  }

  const cleanText = text.trim();

  // Helper to attempt JSON.parse with sanitization
  const tryParse = (str: string): any => {
    try {
      return JSON.parse(str);
    } catch {
      // Clean trailing commas before } or ]
      const cleaned = str.replace(/,\s*([}\]])/g, '$1');
      try {
        return JSON.parse(cleaned);
      } catch {
        // Fix potential raw unescaped newlines inside JSON string values
        // Replace literal newlines that are NOT preceded by a backslash inside quotes
        try {
          const sanitized = cleaned.replace(/"([^"\\]*(\\.[^"\\]*)*)"/g, (match) => {
            return match
              .replace(/\r\n/g, '\\n')
              .replace(/\n/g, '\\n')
              .replace(/\r/g, '\\r')
              .replace(/\t/g, '\\t');
          });
          return JSON.parse(sanitized);
        } catch {
          return null;
        }
      }
    }
  };

  // 1. Try to extract from ```json ... ``` or ``` ... ``` block
  const fenceMatch = cleanText.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    const parsed = tryParse(fenceMatch[1].trim());
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  }

  // 2. Try parsing the entire string directly
  const parsedDirect = tryParse(cleanText);
  if (parsedDirect && typeof parsedDirect === 'object') {
    return parsedDirect;
  }

  // 3. Locate first '{' and last '}' and try parsing substring
  const firstBrace = cleanText.indexOf('{');
  const lastBrace = cleanText.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const substring = cleanText.substring(firstBrace, lastBrace + 1).trim();
    const parsedSub = tryParse(substring);
    if (parsedSub && typeof parsedSub === 'object') {
      return parsedSub;
    }
  }

  throw new Error('Could not find or parse valid JSON block in response');
}

export class AiService {
  private ai: GoogleGenAI;
  private defaultModel = 'gemini-3.5-flash-lite';
  private fallbackModels = ['gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-3.6-flash'];
  private readonly requestTimeoutMs = 25000;
  private readonly defaultTotalBudgetMs = 60000;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }

  /**
   * Helper to execute an async AI operation with a strict timeout and AbortSignal.
   * Prevents hanging requests indefinitely and cleans up timers reliably.
   */
  private async executeWithTimeout<T>(
    operation: (abortSignal: AbortSignal) => Promise<T>,
    timeoutMs: number = this.requestTimeoutMs
  ): Promise<T> {
    const controller = new AbortController();
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        controller.abort();
        reject(new Error(`AI request timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    try {
      return await Promise.race([operation(controller.signal), timeoutPromise]);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  /**
   * Robust generation helper with automatic model fallback and bounded total time budget.
   * Immediately falls back to the next model on timeout, 503, 429, or invalid/truncated output.
   */
  private async generateContentWithFallback<T = string>(
    contents: string,
    options: {
      responseMimeType?: string;
      systemInstruction?: string;
      timeoutMs?: number;
      totalBudgetMs?: number;
      parser?: (text: string) => T;
    } = {}
  ): Promise<{ text: string; parsed?: T; modelUsed: string }> {
    const modelsToTry = [this.defaultModel, ...this.fallbackModels];
    const perAttemptTimeoutMs = options.timeoutMs ?? this.requestTimeoutMs;
    const totalBudgetMs = options.totalBudgetMs ?? this.defaultTotalBudgetMs;
    const deadline = Date.now() + totalBudgetMs;
    let lastError: any = null;

    for (const model of modelsToTry) {
      const remainingBudgetMs = deadline - Date.now();
      if (remainingBudgetMs <= 1000) {
        logger.warn({ totalBudgetMs }, 'Gemini fallback total time budget exhausted');
        break;
      }

      const attemptTimeoutMs = Math.min(perAttemptTimeoutMs, remainingBudgetMs);

      try {
        logger.info({ model, timeoutMs: attemptTimeoutMs }, 'Calling Gemini API');
        const response = await this.executeWithTimeout(
          (abortSignal) =>
            this.ai.models.generateContent({
              model,
              contents,
              config: {
                responseMimeType: options.responseMimeType,
                systemInstruction: options.systemInstruction,
                abortSignal,
              },
            }),
          attemptTimeoutMs
        );

        const text = response.text?.trim();
        if (!text) {
          throw new Error(`Model ${model} returned an empty response`);
        }

        if (options.parser) {
          const parsed = options.parser(text);
          return { text, parsed, modelUsed: model };
        }

        return { text, modelUsed: model };
      } catch (error: any) {
        lastError = error;
        const isTransient =
          error?.message?.includes('503') ||
          error?.message?.includes('429') ||
          error?.message?.includes('high demand') ||
          error?.status === 503 ||
          error?.status === 429;
        const isTimeout = error?.name === 'AbortError' || error?.message?.includes('timed out');

        logger.warn(
          { model, error: error?.message || error, isTransient, isTimeout },
          'Gemini model call failed, falling back to next model'
        );
      }
    }

    throw lastError || new Error('All configured Gemini models failed to generate content');
  }

  /**
   * Generates structured JSON output using Gemini's native JSON mode with automatic model fallback.
   */
  public async generateJson<T = any>(
    prompt: string,
    systemInstruction?: string,
    options?: { timeoutMs?: number; totalBudgetMs?: number }
  ): Promise<T> {
    try {
      logger.info({ promptLength: prompt.length }, 'Sending JSON request to Gemini API');
      const { parsed } = await this.generateContentWithFallback<T>(prompt, {
        responseMimeType: 'application/json',
        systemInstruction:
          systemInstruction ||
          'You are an expert DSA instructor. Output strictly valid JSON matching the requested schema. Do not include markdown code block formatting or conversational chatter.',
        timeoutMs: options?.timeoutMs,
        totalBudgetMs: options?.totalBudgetMs,
        parser: (text) => parseGeminiJsonResponse(text) as T,
      });
      return parsed as T;
    } catch (error: any) {
      const isTimeout = error?.name === 'AbortError' || error?.message?.includes('timed out');
      logger.error({ error: error.message || error, isTimeout }, 'Error in generateJson');
      if (isTimeout) {
        throw new ServiceUnavailableError('AI service request timed out. Please try again.');
      }
      throw error;
    }
  }

  /**
   * Generates text content based on a prompt.
   * Proper error handling is implemented to never log or expose the API key.
   */
  public async generateText(prompt: string): Promise<string> {
    try {
      logger.info({ promptLength: prompt.length }, 'Sending text request to Gemini API');
      const { text } = await this.generateContentWithFallback(prompt, {
        systemInstruction: `You are a computer science tutor. You explain data structure and algorithm (DSA) problems.

Every response you generate MUST follow this exact structure, divided into two distinct sections:

=== SECTION 1: USER SOLUTION BREAKDOWN ===

### Approach
Explain the user's actual approach in 3–5 clear steps (use numbered list, e.g., 1., 2., 3.). Only mention the important logic.

### Walkthrough Example
Use one small example and show the key steps of the user's approach. Do not provide a huge dry run.

### Complexity
- Time: O(...)
- Space: O(...)

=== SECTION 2: BETTER OR ALTERNATIVE SOLUTION ===

Determine if the user's solution is optimal:
- CASE A: The user's solution is NOT optimal. Generate a genuinely better/optimal approach.
- CASE B: The user's solution IS already optimal. Generate an alternative valid approach that is meaningfully different (e.g., using a different strategy, data structure, or traversal). Do not simply rename variables or rewrite the same algorithm. If there is genuinely no alternative, explain that the user's solution is optimal and explain why.

Follow this structure for Section 2:

### Alternative Approach
Explain the better or alternative approach in 2–4 short points (use numbered list).

### Why Use It
Briefly explain how it differs from the user's approach and when it can be useful.

### Complexity
- Time: O(...)
- Space: O(...)

### Alternative Solution Code
Provide a complete, clean code implementation of this better/alternative solution in the SAME programming language as the user's solution, wrapped in a markdown code block.

Strict Length Limits:
- Maximum total output: 600 words.
- Keep explanation direct, beginner-friendly, and avoid unnecessary introductions/conclusions. Use proper Markdown formatting.`,
      });

      return text;
    } catch (error: any) {
      const isTimeout = error?.name === 'AbortError' || error?.message?.includes('timed out');
      logger.error({ error: error.message || error, isTimeout }, 'Error in generateText');
      if (isTimeout) {
        throw new InternalServerError('AI service request timed out');
      }
      throw new InternalServerError('Failed to generate response from AI service');
    }
  }

  public async generateSolutionBreakdown(problem: string, language: string, sourceCode: string): Promise<any> {
    let currentStage = 'prompt_creation';
    let rawResponse = '';

    try {
      // STAGE 1: Prompt Creation
      currentStage = 'prompt_creation';
      const prompt = `You are an expert computer science tutor and algorithm analyst.

CRITICAL REQUIREMENTS:
1. You must analyze the EXACT problem provided in the Problem Context below and generate an analysis ONLY for this specific problem.
2. NEVER return or default to Two Sum or any other problem unless the problem title below is actually Two Sum.
3. "originalSolution": Must analyze and explain ONLY the user's actual submitted solution code below. Do NOT replace or substitute the user's code with optimal or different code here. Explain the user's actual logic, even if it is brute force, suboptimal, or incomplete.
4. "alternativeSolution": Must provide a complete, working, correct, executable alternative or better solution code written in ${language} that solves the CURRENT problem.
5. "alternativeSolution.code": Must contain ONLY clean, executable code in ${language}. Never include markdown commentary, explanation, or logic text inside the code string.
6. BOTH originalSolution and alternativeSolution "example" walkthroughs MUST trace the SAME example from the problem description below step-by-step.
7. "alternativeSolution.isBetter": Set to true ONLY if the alternative solution has a strictly better Big-O time or space complexity than the user's solution. If the complexity is equivalent but uses a different data structure or strategy, set to false.

PROBLEM CONTEXT:
${problem}

USER'S SUBMITTED CODE (${language}):
${sourceCode}

You must return a single JSON object with the following structure:
{
  "originalSolution": {
    "understanding": "A short 1-2 line explanation of what the problem is asking.",
    "approach": "2-4 concise bullet points explaining the main idea/mechanics of the user's submitted code ONLY.",
    "example": "A step-by-step walkthrough trace showing how the user's submitted code executes on the EXACT example from the problem description.",
    "steps": [
      "Key step 1 of user's algorithm",
      "Key step 2 of user's algorithm"
    ],
    "timeComplexity": "O(...) - one short explanation for this time complexity",
    "spaceComplexity": "O(...) - one short explanation for this space complexity"
  },
  "alternativeSolution": {
    "hasAlternative": true,
    "isBetter": false,
    "code": "A complete, correct, working, executable code implementation of the alternative/better solution solving the CURRENT problem.",
    "approach": "2-4 concise bullet points explaining the main idea/mechanics of this generated alternative solution code ONLY.",
    "example": "A step-by-step walkthrough trace showing how this generated alternative solution executes on the EXACT SAME example from the problem description.",
    "steps": [
      "Key step 1 of alternative algorithm",
      "Key step 2 of alternative algorithm"
    ],
    "timeComplexity": "O(...) - one short explanation for this time complexity",
    "spaceComplexity": "O(...) - one short explanation for this space complexity"
  }
}`;

      // STAGE 2: API Request
      currentStage = 'api_request';
      logger.info('Sending solution breakdown request to Gemini API');
      const { text: responseText, modelUsed } = await this.generateContentWithFallback(prompt, {
        responseMimeType: 'application/json',
      });

      // STAGE 3: Provider Response Validation
      currentStage = 'provider_response';
      if (!responseText || !responseText.trim()) {
        throw new Error(`Gemini API returned an empty response from model ${modelUsed}`);
      }
      rawResponse = responseText;

      // STAGE 4: JSON Extraction
      currentStage = 'json_extraction';
      const parsedJson = parseGeminiJsonResponse(rawResponse);

      // STAGE 5: Schema Validation and Normalization
      currentStage = 'schema_validation';
      let originalSolution = parsedJson.originalSolution;
      let alternativeSolution = parsedJson.alternativeSolution;

      // Handle cases where the top-level keys might be wrapped inside a parent object
      const keys = Object.keys(parsedJson);
      if (keys.length === 1 && typeof parsedJson[keys[0]] === 'object' && parsedJson[keys[0]] !== null) {
        const inner = parsedJson[keys[0]];
        if (inner.originalSolution || inner.alternativeSolution) {
          originalSolution = inner.originalSolution || originalSolution;
          alternativeSolution = inner.alternativeSolution || alternativeSolution;
        }
      }

      if (!originalSolution) {
        throw new Error('AI response is missing required "originalSolution" section');
      }

      if (!alternativeSolution) {
        alternativeSolution = {
          hasAlternative: false,
          isBetter: false,
          code: '',
          approach: '',
          example: '',
          steps: [],
          timeComplexity: '',
          spaceComplexity: '',
        };
      } else {
        if (alternativeSolution.code && alternativeSolution.code.trim()) {
          alternativeSolution.hasAlternative = true;
        }
      }

      return {
        originalSolution,
        alternativeSolution,
      };
    } catch (error: any) {
      const isTimeout = error?.name === 'AbortError' || error?.message?.includes('timed out');
      logger.error(
        {
          stage: currentStage,
          error: error?.message || error,
          isTimeout,
          rawResponseSnippet: rawResponse ? rawResponse.substring(0, 300) : undefined,
        },
        `Failed during solution breakdown pipeline at stage: ${currentStage}`
      );

      if (isTimeout) {
        throw new InternalServerError('AI service request timed out');
      }
      throw new InternalServerError(`Failed to generate solution breakdown [${currentStage}]: ${error?.message || 'Unknown error'}`);
    }
  }

  public async generateTutorialRecommendation(problem: string, solution?: string): Promise<{ query: string; explanation: string }> {
    const prompt = `You are a computer science tutor. Find the best YouTube tutorial for this DSA problem:
${problem}
${solution ? `\nThe user's solution code:\n${solution}` : ''}

Please provide:
1. A highly specific YouTube search query (e.g. "takeUforward Reverse Linked List" or "NeetCode Two Sum Python") that will return the most relevant and clean tutorial explaining this concept or problem.
2. A concise 1–2 sentence explanation ("Why this tutorial?") explaining why this video is helpful for understanding this problem.

Every response you generate MUST contain ONLY a single JSON block. Do NOT wrap it in markdown block or backticks. Follow this exact JSON format:
{
  "query": "search query here",
  "explanation": "1-2 sentences explanation here"
}`;

    try {
      logger.info('Sending tutorial recommendation request to Gemini API');
      const response = await this.executeWithTimeout((abortSignal) =>
        this.ai.models.generateContent({
          model: this.defaultModel,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            abortSignal,
          },
        })
      );

      if (!response.text) {
        throw new Error('Gemini API returned an empty text response');
      }

      const clean = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
      const jsonMatch = clean.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Could not find JSON block in response');
      }

      const parsedJson = JSON.parse(jsonMatch[0].trim());
      if (!parsedJson.query || !parsedJson.explanation) {
        throw new Error('JSON structure does not match expected format');
      }

      return parsedJson;
    } catch (error: any) {
      logger.error({ error: error.message || error }, 'Error calling Gemini API for tutorial recommendation');
      throw new InternalServerError('Failed to generate tutorial recommendation from AI service');
    }
  }

  public async searchYouTube(query: string): Promise<CandidateVideo[]> {
    try {
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        }
      });
      const html = await res.text();

      const match = html.match(/ytInitialData\s*=\s*({[\s\S]*?});/);
      if (!match) return [];

      const data = JSON.parse(match[1]);
      const contents = data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents;
      if (!contents) return [];

      const candidates: CandidateVideo[] = [];
      for (const content of contents) {
        const itemSection = content?.itemSectionRenderer?.contents;
        if (!itemSection) continue;

        for (const item of itemSection) {
          const video = item?.videoRenderer;
          if (!video) continue;

          const videoId = video?.videoId;
          const title = video?.title?.runs?.[0]?.text;
          const channelName = video?.ownerText?.runs?.[0]?.text;
          if (videoId && title && channelName) {
            candidates.push({
              id: videoId,
              title,
              channelName,
              thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              url: `https://www.youtube.com/watch?v=${videoId}`,
              views: parseViews(video),
              daysAgo: parseRecencyInDays(video)
            });
            if (candidates.length >= 10) {
              break;
            }
          }
        }
        if (candidates.length >= 10) {
          break;
        }
      }
      return candidates;
    } catch (error) {
      logger.error({ error }, 'Error searching YouTube');
      return [];
    }
  }

  public async generatePracticeProblem(
    problemTitle: string,
    problemDescription: string,
    concept: string,
    language: string
  ): Promise<any> {
    const prompt = `You are an expert computer science tutor and algorithm designer.
    
Create a NEW, original coding practice problem based on the concept/algorithm of the following problem:
Parent Problem Title: ${problemTitle}
Parent Problem Description: ${problemDescription}
Target Concept/Topic: ${concept}
Target Programming Language: ${language}

CRITICAL RULES:
1. The new practice problem MUST be completely original and NOT a direct copy, rephrase, or duplicate of the parent problem.
2. The new practice problem MUST NOT be a well-known LeetCode problem (e.g. do not just copy another LeetCode problem).
3. The difficulty of the new practice problem MUST BE "Easy" — keep it simple, straightforward, and beginner-friendly.
4. You must generate exactly 2-3 visible test cases and 3-5 hidden test cases (including at least one edge case). Do NOT generate dozens of test cases.
5. All test case inputs and expected outputs must be formatted in a simple name-value assignments format suitable for programmatic execution.
   Example input format:
   nums = [1, 2, 3]
   target = 4
   Example output format:
   3
6. You must return a single JSON object (no markdown formatting, no backticks, no wrap, just the raw JSON) with the following structure:
{
  "title": "A short, descriptive title",
  "description": "Clear and simple problem description",
  "inputFormat": "Description of the input parameters",
  "outputFormat": "Description of the expected output",
  "constraints": [
    "Constraint 1",
    "Constraint 2"
  ],
  "example": {
    "input": "nums = [1, 2, 3]\\ntarget = 4",
    "output": "3",
    "explanation": "Brief explanation of the output for this example"
  },
  "concept": "${concept}",
  "language": "${language}",
  "starterCode": "Clean starter code class/function matching LeetCode conventions. For Python: class Solution:\\n    def solve(self, nums: list[int], target: int) -> int:\\n        pass\\nFor C++: class Solution {\\npublic:\\n    int solve(vector<int>& nums, int target) {\\n        \\n    }\\n};\\nFor Java: class Solution {\\n    public int solve(int[] nums, int target) {\\n        \\n    }\\n}",
  "solutionCode": "Complete, correct working solution code implementing the logic in the target programming language",
  "visibleTestCases": [
    {
      "input": "nums = [1, 2, 3]\\ntarget = 4",
      "output": "3"
    }
  ],
  "hiddenTestCases": [
    {
      "input": "nums = [2, 2]\\ntarget = 4",
      "output": "4"
    }
  ]
}`;

    let rawResponse = '';
    try {
      logger.info('Generating practice problem from Gemini API');
      const response = await this.executeWithTimeout((abortSignal) =>
        this.ai.models.generateContent({
          model: this.defaultModel,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            abortSignal,
          },
        })
      );

      if (!response.text) {
        throw new Error('Gemini API returned an empty response');
      }

      rawResponse = response.text;
      const parsedJson = parseGeminiJsonResponse(rawResponse);
      
      if (!parsedJson.title || !parsedJson.description || !parsedJson.visibleTestCases || !parsedJson.hiddenTestCases) {
        throw new Error('JSON structure does not match expected format');
      }

      return parsedJson;
    } catch (error: any) {
      const isTimeout = error?.name === 'AbortError' || error?.message?.includes('timed out');
      if (rawResponse) {
        logger.error({ error: error.message || error, rawResponse }, 'Error parsing practice problem response');
      } else {
        logger.error({ error: error.message || error, isTimeout }, 'Error calling Gemini API for practice problem');
      }
      if (isTimeout) {
        throw new InternalServerError('AI service request timed out');
      }
      throw new InternalServerError('Failed to generate practice problem from AI service');
    }
  }

  public async generatePracticeFeedback(
    problemTitle: string,
    problemDescription: string,
    userCode: string,
    language: string,
    testResults: string
  ): Promise<any> {
    const prompt = `You are an expert computer science tutor.
Analyze the user's solution code for this practice problem:
Practice Problem Title: ${problemTitle}
Practice Problem Description: ${problemDescription}

User's Solution Code (in ${language}):
${userCode}

Test Execution Results:
${testResults}

Provide constructive feedback. Follow these CRITICAL GUIDELINES:
1. Do NOT show the complete correct solution code.
2. If the user's code is incorrect, explain what is wrong and guide them towards the fix using hints, rather than directly giving the working code.
3. Return a single JSON object (no markdown formatting, no backticks, no wrap, just the raw JSON) with the following structure:
{
  "correctPoints": "What the user did correctly (1-2 sentences)",
  "wrongPoints": "What is wrong, if anything (1-2 sentences). Set to 'None' if the solution is completely correct.",
  "timeComplexity": "O(...) - brief explanation",
  "spaceComplexity": "O(...) - brief explanation",
  "hint": "One useful hint for improvement or fixing the issue",
  "passed": true
}`;

    let rawResponse = '';
    try {
      logger.info('Generating practice feedback from Gemini API');
      const response = await this.executeWithTimeout((abortSignal) =>
        this.ai.models.generateContent({
          model: this.defaultModel,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            abortSignal,
          },
        })
      );

      if (!response.text) {
        throw new Error('Gemini API returned an empty response');
      }

      rawResponse = response.text;
      const parsedJson = parseGeminiJsonResponse(rawResponse);
      
      if (parsedJson.passed === undefined) {
        parsedJson.passed = !testResults.toLowerCase().includes('fail');
      }

      return parsedJson;
    } catch (error: any) {
      const isTimeout = error?.name === 'AbortError' || error?.message?.includes('timed out');
      if (rawResponse) {
        logger.error({ error: error.message || error, rawResponse }, 'Error parsing practice feedback response');
      } else {
        logger.error({ error: error.message || error, isTimeout }, 'Error calling Gemini API for practice feedback');
      }
      if (isTimeout) {
        throw new InternalServerError('AI service request timed out');
      }
      throw new InternalServerError('Failed to generate practice feedback from AI service');
    }
  }
}

function parseViews(videoRenderer: any): number | undefined {
  const text = videoRenderer?.viewCountText?.simpleText ||
               videoRenderer?.viewCountText?.runs?.[0]?.text ||
               videoRenderer?.shortViewCountText?.simpleText ||
               videoRenderer?.shortViewCountText?.runs?.[0]?.text;
  if (!text) return undefined;
  
  const cleanText = text.toLowerCase();
  const numMatch = cleanText.match(/([0-9.,]+)\s*([km]?)/);
  if (!numMatch) return undefined;
  
  let num = parseFloat(numMatch[1].replace(/,/g, ''));
  const multiplier = numMatch[2];
  
  if (multiplier === 'k') {
    num *= 1000;
  } else if (multiplier === 'm') {
    num *= 1000000;
  }
  
  return isNaN(num) ? undefined : Math.round(num);
}

function parseRecencyInDays(videoRenderer: any): number | undefined {
  const text = videoRenderer?.publishedTimeText?.simpleText ||
               videoRenderer?.publishedTimeText?.runs?.[0]?.text;
  if (!text) return undefined;
  
  const clean = text.toLowerCase();
  
  if (clean.includes('hour') || clean.includes('minute') || clean.includes('second')) {
    return 0;
  }
  
  const match = clean.match(/(\d+)\s+(day|week|month|year)s?\s+ago/);
  if (!match) return undefined;
  
  const count = parseInt(match[1], 10);
  const unit = match[2];
  
  if (unit === 'day') return count;
  if (unit === 'week') return count * 7;
  if (unit === 'month') return count * 30;
  if (unit === 'year') return count * 365;
  
  return undefined;
}

export const aiService = new AiService();

