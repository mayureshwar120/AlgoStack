export interface KeyValueHighlight {
  label: string;
  value: string;
}

export interface ArrayVisualElement {
  value: string;
  index: number;
  pointers?: string[]; // e.g. ["left", "right"]
  isCompared?: boolean;
  isMatch?: boolean;
}

export interface NodeVisualElement {
  value: string;
  label?: string; // e.g. "curr", "head"
  isCurrent?: boolean;
}

export type StepVisual =
  | { type: 'array'; items: ArrayVisualElement[] }
  | { type: 'stack'; items: string[] }
  | { type: 'nodes'; items: NodeVisualElement[] };

export interface WalkthroughStep {
  stepNumber: number;
  totalSteps: number;
  title: string;
  explanation: string;
  keyValues?: KeyValueHighlight[];
  visual?: StepVisual;
  result?: string;
}

export interface ParsedWalkthrough {
  title: string;
  input?: string;
  output?: string;
  steps: WalkthroughStep[];
}

/**
 * Splits markdown text into the preceding Approach section and the Walkthrough Example section.
 */
export function splitLogicAndWalkthrough(text: string): {
  approachText: string;
  walkthroughText: string;
  walkthroughTitle: string;
} {
  if (!text || typeof text !== 'string') {
    return { approachText: '', walkthroughText: '', walkthroughTitle: 'Walkthrough Example' };
  }

  const regex = /(?:^|\n)(#{2,4}\s*(?:(?:\d+[.)]\s*)?(?:Walkthrough(?:\s+Example)?|Example(?:\s+Walkthrough)?)))(?:\n|$)([\s\S]*)$/i;
  const match = text.match(regex);

  if (match && match.index !== undefined) {
    const rawTitle = match[1].replace(/^#{2,4}\s*/, '').trim();
    const approachText = text.substring(0, match.index).trim();
    const walkthroughText = match[2].trim();
    return {
      approachText,
      walkthroughText,
      walkthroughTitle: rawTitle || 'Walkthrough Example',
    };
  }

  return {
    approachText: text,
    walkthroughText: '',
    walkthroughTitle: 'Walkthrough Example',
  };
}

/**
 * Cleans markdown formatting for titles and labels.
 */
function cleanFormatting(str: string): string {
  return str
    .replace(/^[-*•\d+.)\s]+/, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

/**
 * Extracts array elements from text like `[2, 7, 11, 15]` or `[(2,0), (7,1), ...]`.
 * Returns null if not a simple linear array of 2..10 items.
 */
function extractLinearArray(str: string): string[] | null {
  const match = str.match(/\[([0-9a-zA-Z_,\s.()"'-]+)\]/);
  if (!match) return null;
  const inside = match[1].trim();
  if (!inside || inside.includes('[[')) return null;

  // Handle tuples like (2,0), (7,1)
  if (inside.includes('(') && inside.includes(')')) {
    const tuples = inside.match(/\([^)]+\)/g);
    if (tuples && tuples.length >= 2 && tuples.length <= 10) {
      return tuples.map((t) => t.trim());
    }
  }

  // Handle standard comma-separated numbers/strings
  const items = inside
    .split(',')
    .map((s) => s.replace(/["']/g, '').trim())
    .filter(Boolean);

  if (items.length >= 2 && items.length <= 10) {
    return items;
  }

  return null;
}

/**
 * Extracts key state values (e.g. Current = 8, Target = 10, Check = 8 < 10, Sum = 17)
 */
function extractKeyValues(text: string): KeyValueHighlight[] | undefined {
  const kvs: KeyValueHighlight[] = [];
  const seen = new Set<string>();

  // Matches pattern: "current value is 8 and the target is 10"
  const valTargetMatch = text.match(/current\s+value\s+is\s+`?([0-9a-zA-Z_+-]+)`?\s+and\s+the\s+target\s+is\s+`?([0-9a-zA-Z_+-]+)`?/i);
  if (valTargetMatch) {
    seen.add('current');
    seen.add('target');
    kvs.push({ label: 'Current', value: valTargetMatch[1] });
    kvs.push({ label: 'Target', value: valTargetMatch[2] });
  }

  // Comparison expressions: e.g. 17 > 9, 8 < 10, 9 == 9
  const compMatch = text.match(/(\d+(?:\.\d+)?\s*(?:>|<|==|<=|>=|!=|\\le)\s*\d+(?:\.\d+)?)/);
  if (compMatch) {
    const expr = compMatch[1].replace('\\le', '<=');
    kvs.push({ label: 'Check', value: expr });
  }

  // Common variable assignments: var = val (limit to short meaningful tokens)
  const assignMatches = text.matchAll(/(?:`|\b)([a-zA-Z_]\w*)\s*=\s*([^`\s,;.]+)(?:`|\b)/g);
  for (const m of assignMatches) {
    const name = m[1].trim();
    const value = m[2].trim();
    const lowerName = name.toLowerCase();
    if (
      !seen.has(lowerName) &&
      ['target', 'need', 'sum', 'diff', 'left', 'right', 'mid', 'k', 'h', 'val', 'current'].includes(lowerName) &&
      value.length <= 15
    ) {
      seen.add(lowerName);
      kvs.push({ label: name, value });
    }
  }

  return kvs.length > 0 ? kvs : undefined;
}

/**
 * Problem-aware helper to build an array visual ONLY when the algorithm step actually touches pointers or elements.
 */
function buildArrayVisual(stepText: string, initialArray: string[] | null, stepIdx: number, totalSteps: number): StepVisual | undefined {
  if (!initialArray || initialArray.length === 0) return undefined;

  const lower = stepText.toLowerCase();
  // ONLY show array visual if this step actually mentions pointers, indices, or array elements
  const touchesArray =
    lower.includes('left pointer') ||
    lower.includes('right pointer') ||
    lower.includes('mid') ||
    lower.includes('pointer at') ||
    lower.includes('pair each') ||
    lower.includes('sorted array') ||
    lower.includes('nums[') ||
    lower.includes('move right') ||
    lower.includes('move left') ||
    lower.includes('index');

  if (!touchesArray) {
    return undefined;
  }

  // Extract pointer names & targets
  const leftMatch = stepText.match(/left\s*(?:pointer)?\s*(?:at\s*|is\s*|[:=]\s*)?(`?\([^)]+\)`?|`?\d+`?)/i);
  const rightMatch = stepText.match(/(?:move\s+)?right\s*(?:pointer)?\s*(?:at\s*|to\s*|is\s*|[:=]\s*)?(`?\([^)]+\)`?|`?\d+`?)/i);
  const midMatch = stepText.match(/mid(?:point)?\s*(?:is\s*|at\s*|[:=]\s*)?(`?\d+`?)/i);

  const leftTarget = leftMatch ? leftMatch[1].replace(/[`]/g, '').trim() : undefined;
  const rightTarget = rightMatch ? rightMatch[1].replace(/[`]/g, '').trim() : undefined;
  const midTarget = midMatch ? midMatch[1].replace(/[`]/g, '').trim() : undefined;

  const isMatchStep = lower.includes('match') || lower.includes('found') || lower.includes('==');

  const items: ArrayVisualElement[] = initialArray.map((val, idx) => {
    const pointers: string[] = [];
    let isCompared = false;
    let isMatch = false;

    if (leftTarget) {
      if (leftTarget === String(idx) || val.includes(leftTarget)) {
        pointers.push('left');
        isCompared = true;
      }
    } else if (stepIdx > 0 && idx === 0) {
      // Default left pointer at index 0 for two-pointer tracking
      pointers.push('left');
    }

    if (rightTarget) {
      if (rightTarget === String(idx) || val.includes(rightTarget)) {
        pointers.push('right');
        isCompared = true;
      }
    }

    if (midTarget && (midTarget === String(idx) || val.includes(midTarget))) {
      pointers.push('mid');
      isCompared = true;
    }

    if (isMatchStep && (pointers.length > 0 || (stepIdx === totalSteps - 1 && idx <= 1))) {
      isMatch = true;
    }

    return {
      value: val,
      index: idx,
      pointers: pointers.length > 0 ? pointers : undefined,
      isCompared,
      isMatch,
    };
  });

  // Only return visual if at least one pointer is placed or compared
  const hasActiveInteraction = items.some((item) => item.pointers && item.pointers.length > 0);
  if (!hasActiveInteraction && stepIdx > 0) {
    return undefined;
  }

  return { type: 'array', items };
}

/**
 * Problem-aware helper to build a stack visual ONLY when stack push/pop actually occurs.
 */
function buildStackVisual(stepText: string, currentStack: string[]): StepVisual | undefined {
  const lower = stepText.toLowerCase();
  const pushMatch = stepText.match(/(?:push(?:es)?)\s*(`?[^`\s]+`?)/i);

  if (pushMatch) {
    const item = pushMatch[1].replace(/[`"']/g, '').trim();
    currentStack.push(item);
    return { type: 'stack', items: [...currentStack] };
  }

  if (lower.includes('pop') || lower.includes('pops')) {
    if (currentStack.length > 0) {
      currentStack.pop();
    }
    return { type: 'stack', items: [...currentStack] };
  }

  return undefined;
}

/**
 * Problem-aware helper to build a linked-list node visual ONLY when node traversal/connections are mentioned.
 */
function buildLinkedListVisual(stepText: string): StepVisual | undefined {
  const nodeMatch = stepText.match(/(?:node\s*`?([0-9a-zA-Z_]+)`?|([0-9a-zA-Z_]+)\s*->\s*([0-9a-zA-Z_]+))/i);
  if (nodeMatch) {
    if (nodeMatch[2] && nodeMatch[3]) {
      return {
        type: 'nodes',
        items: [
          { value: nodeMatch[2], label: 'prev' },
          { value: nodeMatch[3], label: 'curr', isCurrent: true },
        ],
      };
    }
    if (nodeMatch[1]) {
      return {
        type: 'nodes',
        items: [{ value: nodeMatch[1], label: 'current', isCurrent: true }],
      };
    }
  }
  return undefined;
}

/**
 * Generates a concise, informative step title.
 */
function generateStepTitle(stepText: string, idx: number, total: number): string {
  const clean = cleanFormatting(stepText);
  const colonIdx = clean.indexOf(':');

  if (colonIdx > 0 && colonIdx <= 30) {
    const candidate = clean.substring(0, colonIdx).replace(/^Step\s*\d+[:.-]?\s*/i, '').trim();
    if (candidate) return candidate;
  }

  const lower = clean.toLowerCase();
  if (idx === total - 1 || lower.includes('return') || lower.includes('output')) {
    return 'Final Result';
  }
  if (lower.includes('match') || lower.includes('found')) {
    return 'Match Found';
  }
  if (lower.includes('compare') || lower.includes('is 8 and the target is') || lower.includes('sum is')) {
    return 'Compare Values';
  }
  if (lower.includes('pointer') || lower.includes('move right') || lower.includes('move left') || lower.includes('current.next')) {
    return 'Update Pointer';
  }
  if (lower.includes('push')) {
    return 'Push to Stack';
  }
  if (lower.includes('pop')) {
    return 'Pop from Stack';
  }
  if (idx === 0 || lower.includes('initialize') || lower.includes('setup')) {
    return 'Initialize State';
  }

  // Default to first few words
  const words = clean.split(' ').slice(0, 5).join(' ');
  return words.length < clean.length ? `${words}...` : words;
}

/**
 * Main parser entry point.
 */
export function parseWalkthrough(
  walkthroughText: string,
  fallbackSteps?: string[],
  sectionTitle?: string
): ParsedWalkthrough {
  const cleanText = (walkthroughText || '').trim();

  // Extract Input & Output
  const inputMatch = cleanText.match(/(?:^|\n)\*{0,2}Input:\*{0,2}\s*([^\n\r]+)/i);
  const outputMatch = cleanText.match(/(?:^|\n)\*{0,2}Output:\*{0,2}\s*([^\n\r]+)/i);

  const input = inputMatch ? inputMatch[1].trim() : undefined;
  const output = outputMatch ? outputMatch[1].trim() : undefined;

  let bodyText = cleanText;
  const wtPrefixMatch = cleanText.match(/(?:^|\n)\*{0,2}Walkthrough:\*{0,2}\s*([\s\S]+)/i);
  if (wtPrefixMatch) {
    bodyText = wtPrefixMatch[1].trim();
  }

  // Strip input and output lines from body
  const cleanedBody = bodyText
    .replace(/(?:^|\n)\*{0,2}Input:\*{0,2}\s*[^\n\r]+/gi, '')
    .replace(/(?:^|\n)\*{0,2}Output:\*{0,2}\s*[^\n\r]+/gi, '')
    .trim();

  // Linear array if present in Input or body
  const initialArray = input ? extractLinearArray(input) : extractLinearArray(cleanedBody);

  // Parse raw step sentences
  let rawStepStrings: string[] = [];

  if (/(?:^|\n)(?:Step\s*\d+|\d+[.)]|\*\s*Step)/i.test(cleanedBody)) {
    rawStepStrings = cleanedBody
      .split(/(?:^|\n)(?=(?:Step\s*\d+|\d+[.)]|\*\s*Step))/i)
      .map((s) => s.trim())
      .filter((s) => s.length > 5 && !s.toLowerCase().startsWith('input:') && !s.toLowerCase().startsWith('output:'));
  } else {
    rawStepStrings = cleanedBody
      .split(/(?<=\.)\s+(?=[A-Z0-9])|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 5 && !s.toLowerCase().startsWith('input:') && !s.toLowerCase().startsWith('output:'));
  }

  // Fallback to structured steps if body had no steps
  if (rawStepStrings.length === 0 && fallbackSteps && fallbackSteps.length > 0) {
    rawStepStrings = [...fallbackSteps];
  }

  if (rawStepStrings.length === 0) {
    rawStepStrings = [cleanedBody || 'Walkthrough step explanation.'];
  }

  // Combine intro sentence if short
  if (
    rawStepStrings.length >= 3 &&
    /^(?:The\s+(?:alternative|optimal|original|user's)\s+solution\s+uses|We\s+begin\s+by|In\s+this\s+approach)/i.test(rawStepStrings[0]) &&
    rawStepStrings[0].length < 80
  ) {
    rawStepStrings[1] = `${rawStepStrings[0]} ${rawStepStrings[1]}`;
    rawStepStrings.shift();
  }

  const totalSteps = rawStepStrings.length;
  const runningStack: string[] = [];

  const steps: WalkthroughStep[] = rawStepStrings.map((rawStep, idx) => {
    const stepNumber = idx + 1;
    const cleanStep = cleanFormatting(rawStep);
    const title = generateStepTitle(rawStep, idx, totalSteps);
    const keyValues = extractKeyValues(rawStep);

    // Only generate visuals where they naturally fit and genuinely help!
    let visual: StepVisual | undefined = undefined;

    // Check stack visual first
    const stackVisual = buildStackVisual(rawStep, runningStack);
    if (stackVisual) {
      visual = stackVisual;
    } else {
      // Check linked list visual
      const listVisual = buildLinkedListVisual(rawStep);
      if (listVisual) {
        visual = listVisual;
      } else {
        // Check array visual (strictly conditional)
        const arrayVisual = buildArrayVisual(rawStep, initialArray, idx, totalSteps);
        if (arrayVisual) {
          visual = arrayVisual;
        }
      }
    }

    // Final step result
    let result: string | undefined = undefined;
    if (stepNumber === totalSteps) {
      result = output || (rawStep.match(/(?:return(?:ing)?|result)\s*[:=]?\s*(`?[^`\n.]+`?)/i)?.[1] || undefined);
    }

    return {
      stepNumber,
      totalSteps,
      title,
      explanation: cleanStep,
      keyValues,
      visual,
      result,
    };
  });

  return {
    title: sectionTitle || 'Walkthrough Example',
    input,
    output,
    steps,
  };
}
