import { logger } from '../../utils/logger.js';

export interface LeetCodeExample {
  input: string;
  output: string;
  explanation: string;
}

export interface ProcessedProblemStatement {
  title: string;
  difficulty: string;
  description: string;
  constraints: string[];
  example: LeetCodeExample;
  sourceUrl: string;
}

/**
 * Strips HTML tags and decodes entities safely without corrupting mathematical inequalities.
 * Notice: Tag removal happens BEFORE entity decoding so expressions like "2 <= nums.length"
 * (encoded as "2 &lt;= nums.length") are not mistakenly matched as HTML tags.
 */
export function cleanHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<sup[^>]*>(.*?)<\/sup>/gi, '^$1')
    .replace(/<sub[^>]*>(.*?)<\/sub>/gi, '_$1')
    .replace(/<code[^>]*>(.*?)<\/code>/gi, '$1')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '$1')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '$1')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '$1')
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '$1')
    .replace(/<span[^>]*>(.*?)<\/span>/gi, '$1')
    .replace(/<font[^>]*>(.*?)<\/font>/gi, '$1')
    .replace(/<[^>]+>/g, '') // Strip remaining HTML tags FIRST
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&le;/gi, '<=')
    .replace(/&ge;/gi, '>=')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

/**
 * Deterministically parses LeetCode HTML content to extract:
 * 1. Problem Statement / Description (paragraphs prior to Example 1)
 * 2. Exactly ONE Example (Input, Output, Explanation)
 * 3. Constraints list
 */
export function parseLeetCodeContent(
  content: string,
  title?: string,
  difficulty?: string,
  slug?: string
): ProcessedProblemStatement {
  if (!content) {
    return {
      title: title || '',
      difficulty: difficulty || 'Easy',
      description: '',
      constraints: [],
      example: { input: '', output: '', explanation: '' },
      sourceUrl: slug ? `https://leetcode.com/problems/${slug}/` : '',
    };
  }

  // 1. Separate Description, Examples, and Constraints sections
  // LeetCode examples start with Example 1 markers:
  const example1Regex = /<p[^>]*>\s*<strong[^>]*class="example"[^>]*>\s*Example\s*1\s*:?\s*<\/strong>\s*<\/p>|<strong[^>]*class="example"[^>]*>\s*Example\s*1\s*:?\s*<\/strong>|<p[^>]*>\s*<strong>\s*Example\s*1\s*:?\s*<\/strong>\s*<\/p>|<strong>\s*Example\s*1\s*:?\s*<\/strong>|Example\s*1\s*:/i;

  const exampleMatch = content.match(example1Regex);
  let descriptionHtml = '';
  let restHtml = content;

  if (exampleMatch && exampleMatch.index !== undefined) {
    descriptionHtml = content.substring(0, exampleMatch.index);
    restHtml = content.substring(exampleMatch.index);
  }

  // Find Constraints marker
  const constraintsRegex = /<p[^>]*>\s*<strong>\s*Constraints\s*:?\s*<\/strong>\s*<\/p>|<strong>\s*Constraints\s*:?\s*<\/strong>|Constraints\s*:/i;
  const constraintsMatch = restHtml.match(constraintsRegex);

  let examplesHtml = '';
  let constraintsHtml = '';

  if (constraintsMatch && constraintsMatch.index !== undefined) {
    examplesHtml = restHtml.substring(0, constraintsMatch.index);
    constraintsHtml = restHtml.substring(constraintsMatch.index + constraintsMatch[0].length);
  } else {
    examplesHtml = restHtml;
  }

  // Remove follow-up sections from constraints if any
  const followUpRegex = /<strong>\s*Follow-up:?\s*<\/strong>|Follow-up\s*:/i;
  const followUpMatch = constraintsHtml.match(followUpRegex);
  if (followUpMatch && followUpMatch.index !== undefined) {
    constraintsHtml = constraintsHtml.substring(0, followUpMatch.index);
  }

  // 2. Format description cleanly
  const formattedDescHtml = descriptionHtml
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/li>/gi, '')
    .replace(/<\/p>|<br\s*\/?>/gi, '\n\n');

  const description = cleanHtml(formattedDescHtml)
    .split('\n')
    .map((line) => line.trim())
    .filter((line, idx, arr) => line.length > 0 || (idx > 0 && arr[idx - 1].length > 0))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');

  // 3. Extract Example 1 (input, output, explanation)
  // Isolate Example 1: from start of examplesHtml until Example 2 or end
  const example2Regex = /<p[^>]*>\s*<strong[^>]*class="example"[^>]*>\s*Example\s*2\s*:?\s*<\/strong>\s*<\/p>|<strong[^>]*class="example"[^>]*>\s*Example\s*2\s*:?\s*<\/strong>|<p[^>]*>\s*<strong>\s*Example\s*2\s*:?\s*<\/strong>\s*<\/p>|<strong>\s*Example\s*2\s*:?\s*<\/strong>|Example\s*2\s*:/i;
  const example2Match = examplesHtml.match(example2Regex);

  let example1Html = examplesHtml;
  if (example2Match && example2Match.index !== undefined) {
    example1Html = examplesHtml.substring(0, example2Match.index);
  }

  let exampleInput = '';
  let exampleOutput = '';
  let exampleExplanation = '';

  const preMatch = example1Html.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
  const blockMatch = example1Html.match(/<div[^>]*class="example-block"[^>]*>([\s\S]*?)<\/div>/i);
  const targetExampleBlock = preMatch ? preMatch[1] : (blockMatch ? blockMatch[1] : example1Html);

  const inputMatch = targetExampleBlock.match(
    /(?:<strong>\s*Input\s*:?\s*<\/strong>|Input\s*:)\s*([\s\S]*?)(?=(?:<strong>\s*Output\s*:?\s*<\/strong>|Output\s*:|$))/i
  );
  const outputMatch = targetExampleBlock.match(
    /(?:<strong>\s*Output\s*:?\s*<\/strong>|Output\s*:)\s*([\s\S]*?)(?=(?:<strong>\s*Explanation\s*:?\s*<\/strong>|Explanation\s*:|$))/i
  );
  const explanationMatch = targetExampleBlock.match(
    /(?:<strong>\s*Explanation\s*:?\s*<\/strong>|Explanation\s*:)\s*([\s\S]*?)$/i
  );

  if (inputMatch) exampleInput = cleanHtml(inputMatch[1]);
  if (outputMatch) exampleOutput = cleanHtml(outputMatch[1]);
  if (explanationMatch) exampleExplanation = cleanHtml(explanationMatch[1]);

  // 4. Extract Constraints
  const constraints: string[] = [];
  if (constraintsHtml) {
    const liMatches = constraintsHtml.match(/<li[^>]*>([\s\S]*?)<\/li>/gi);
    if (liMatches) {
      for (const li of liMatches) {
        const cleanedLi = cleanHtml(li);
        if (cleanedLi) {
          constraints.push(cleanedLi);
        }
      }
    } else {
      const lines = constraintsHtml.split(/<\/p>|<br\s*\/?>|\n/i);
      for (const line of lines) {
        const cleaned = cleanHtml(line);
        if (cleaned && !cleaned.toLowerCase().includes('constraints')) {
          constraints.push(cleaned);
        }
      }
    }
  }

  return {
    title: title || '',
    difficulty: difficulty || 'Easy',
    description: description || cleanHtml(content),
    constraints,
    example: {
      input: exampleInput,
      output: exampleOutput,
      explanation: exampleExplanation,
    },
    sourceUrl: slug ? `https://leetcode.com/problems/${slug}/` : '',
  };
}

/**
 * Fetches raw problem data from LeetCode's public GraphQL API.
 */
export async function fetchLeetCodeProblem(slug: string): Promise<ProcessedProblemStatement | null> {
  const normalizedSlug = slug.toLowerCase().trim();
  logger.info({ slug: normalizedSlug }, 'Fetching problem data from LeetCode GraphQL API');

  const query = `query getQuestionDetail($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    title
    titleSlug
    difficulty
    content
  }
}`;

  try {
    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://leetcode.com',
      },
      body: JSON.stringify({
        query,
        variables: { titleSlug: normalizedSlug },
      }),
    });

    if (!response.ok) {
      logger.warn({ status: response.status, slug: normalizedSlug }, 'LeetCode GraphQL endpoint returned non-OK status');
      return null;
    }

    const json = (await response.json()) as any;
    const question = json.data?.question;

    if (!question || !question.content) {
      logger.warn({ slug: normalizedSlug }, 'LeetCode problem not found or has no content');
      return null;
    }

    return parseLeetCodeContent(
      question.content,
      question.title,
      question.difficulty,
      question.titleSlug || normalizedSlug
    );
  } catch (error: any) {
    logger.error({ error: error.message || error, slug: normalizedSlug }, 'Error fetching problem data from LeetCode');
    return null;
  }
}

