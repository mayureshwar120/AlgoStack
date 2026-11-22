import { Response, NextFunction } from 'express';
import { asyncHandler } from '../../middleware/async.middleware.js';
import { AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { aiService } from './ai.service.js';
import { logger } from '../../utils/logger.js';
import { buildTutorialRecommendationRuleBased, buildTutorialSearchQuery } from './queryGenerator.js';
import { rankTutorialVideos } from './videoScorer.js';

function parseComplexityRank(complexity: string): number {
  const normalized = complexity.toLowerCase().replace(/[^a-z0-9!^()]/g, '');
  if (normalized.includes('o(1)')) return 1;
  if (normalized.includes('o(logn)')) return 2;
  if (normalized.includes('o(nlogn)')) return 4;
  if (normalized.includes('o(n^2)')) return 5;
  if (normalized.includes('o(n)')) return 3;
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

export const testAiController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    let problem = req.body.problem || req.body.prompt;
    if (typeof problem === 'object' && problem !== null) {
      const title = problem.title || '';
      const desc = problem.description || '';
      const constraints = Array.isArray(problem.constraints)
        ? problem.constraints.join('\n')
        : (problem.constraints || 'None');
      const example = problem.example ? `Example:\nInput: ${problem.example.input || ''}\nOutput: ${problem.example.output || ''}` : '';
      problem = `Title: ${title}\n\nDescription:\n${desc}\n\n${example}\n\nConstraints:\n${constraints}`;
    } else if (typeof problem !== 'string' || !problem.trim()) {
      problem = 'DSA Problem';
    }

    const language = req.body.language || 'Python';
    const codeToUse = (req.body.sourceCode && req.body.sourceCode.trim())
      ? req.body.sourceCode
      : '// No solution code provided yet.';

    const result = await aiService.generateSolutionBreakdown(problem, language, codeToUse);

    let type: 'better' | 'alternative' | 'none' = 'none';

    if (result.alternativeSolution && result.alternativeSolution.hasAlternative) {
      const isBetterByComplexity = checkIsBetter(
        result.originalSolution.timeComplexity || '',
        result.originalSolution.spaceComplexity || '',
        result.alternativeSolution.timeComplexity || '',
        result.alternativeSolution.spaceComplexity || ''
      );
      const isBetterByAi = result.alternativeSolution.isBetter === true;
      type = (isBetterByComplexity || isBetterByAi) ? 'better' : 'alternative';
    }

    // Clean code to ensure NO markdown fences or trailing commentary inside code block
    let cleanCode = (result.alternativeSolution.code || '').trim();
    const codeBlockMatch = cleanCode.match(/```(?:[a-zA-Z0-9_+-]+)?\s*([\s\S]*?)```/);
    if (codeBlockMatch) {
      cleanCode = codeBlockMatch[1].trim();
    }

    const formatApproach = (app: any): string => {
      if (Array.isArray(app)) {
        return app.map((line: string) => `- ${String(line).trim().replace(/^[-*•\s]+/, '')}`).join('\n');
      }
      return typeof app === 'string' ? app.trim() : '';
    };

    const formatSteps = (steps: any): string[] => {
      if (Array.isArray(steps)) {
        return steps.map((s) => String(s).trim()).filter(Boolean);
      }
      if (typeof steps === 'string') {
        return steps.split('\n').map((s) => s.trim().replace(/^[-*•\d+.)\s]+/, '')).filter(Boolean);
      }
      return [];
    };

    const buildLogic = (approachText: string, exampleText: string): string => {
      const parts: string[] = [];
      if (approachText) {
        const cleanApproach = approachText.replace(/^###\s*(?:1\.\s*)?Approach\s*/i, '').trim();
        parts.push(`### 1. Approach\n\n${cleanApproach}`);
      }
      if (exampleText) {
        const cleanExample = exampleText.replace(/^###\s*(?:2\.\s*)?Walkthrough Example\s*/i, '').trim();
        parts.push(`### 2. Walkthrough Example\n\n${cleanExample}`);
      }
      return parts.join('\n\n');
    };

    const origApproachText = formatApproach(result.originalSolution.approach);
    const origExampleText = typeof result.originalSolution.example === 'string' ? result.originalSolution.example.trim() : '';
    const origLogic = buildLogic(origApproachText, origExampleText);

    const altApproachText = formatApproach(result.alternativeSolution.approach);
    const altExampleText = typeof result.alternativeSolution.example === 'string' ? result.alternativeSolution.example.trim() : '';
    const altLogic = result.alternativeSolution.hasAlternative
      ? buildLogic(altApproachText, altExampleText)
      : '';

    const alternativeSolution = {
      type,
      code: cleanCode,
      logic: altLogic,
      steps: formatSteps(result.alternativeSolution.steps),
      timeComplexity: result.alternativeSolution.timeComplexity || '',
      spaceComplexity: result.alternativeSolution.spaceComplexity || '',
    };

    const originalSolution = {
      approach: origLogic || origApproachText,
      steps: formatSteps(result.originalSolution.steps),
      timeComplexity: result.originalSolution.timeComplexity || '',
      spaceComplexity: result.originalSolution.spaceComplexity || '',
    };

    return res.status(200).json({
      success: true,
      originalSolution,
      alternativeSolution,
    });
  }
);

export const recommendTutorialController = asyncHandler(
  async (req: AuthenticatedRequest, res: Response, _next: NextFunction) => {
    const { title, difficulty, tags, language } = req.body;
    
    // 1. Build the deterministic query and concept
    const { query, concept } = buildTutorialSearchQuery({
      title,
      difficulty,
      tags,
      language
    });
    
    // 2. Fetch candidates from YouTube scraper
    let candidates = await aiService.searchYouTube(query);
    
    // Fallback if no candidates found
    if (!candidates || candidates.length === 0) {
      const fallbackQuery = language
        ? `${title} leetcode ${language} tutorial`
        : `${title} leetcode tutorial`;
      candidates = await aiService.searchYouTube(fallbackQuery);
    }

    if (!candidates || candidates.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No tutorial video found'
      });
    }

    // 3. Score and rank candidates
    const context = { title, difficulty, tags, language, concept };
    const rankedVideos = rankTutorialVideos(candidates, context);

    // 4. Log scoring details in development mode
    if (process.env.NODE_ENV !== 'production') {
      logger.info('--- Candidate Tutorials Scoring ---');
      for (const video of rankedVideos) {
        logger.info(`
Candidate: ${video.title}
Relevance: ${video.relevanceScore}
Title: ${video.problemTitleScore}
Popularity: ${video.popularityScore}
Quality: ${video.qualityScore}
Recency: ${video.recencyScore}
Total: ${video.finalScore}
Channel: ${video.channelName} (${video.views || 0} views, ${video.daysAgo || 'N/A'} days ago)
        `.trim());
      }
      logger.info('------------------------------------');
    }

    // 5. Get winner and build explanation
    const winner = rankedVideos[0];
    const { explanation } = buildTutorialRecommendationRuleBased({
      title,
      difficulty,
      tags,
      language
    });

    const responseTutorial = {
      id: winner.id,
      title: winner.title,
      channelName: winner.channelName,
      thumbnailUrl: winner.thumbnailUrl,
      url: winner.url,
      explanation,
      scoreAtRecommendation: winner.finalScore,
      positionAtRecommendation: 1,
      query
    };

    return res.status(200).json({
      success: true,
      tutorial: responseTutorial
    });
  }
);

