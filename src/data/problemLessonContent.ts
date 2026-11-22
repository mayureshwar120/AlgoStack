import { cSolutionSnippets } from './cSolutionSnippets';
import type { CodeLanguage, Problem, SolutionExplanation, SolutionLesson, VaultLanguage } from '../types/domain';

const languages: CodeLanguage[] = ['Python', 'Java', 'C++', 'JavaScript'];

const VAULT_TO_LEGACY: Record<VaultLanguage, CodeLanguage> = {
  cpp: 'C++',
  python: 'Python',
  c: 'C++',
  java: 'Java',
};

const codeLibrary: Record<string, Record<SolutionExplanation['label'], Record<CodeLanguage, string>>> = {
  'two-sum': {
    'Brute Force': {
      Python: `def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []`,
      Java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                if (nums[i] + nums[j] == target) return new int[] { i, j };
            }
        }
        return new int[] {};
    }
}`,
      'C++': `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        for (int i = 0; i < nums.size(); i++) {
            for (int j = i + 1; j < nums.size(); j++) {
                if (nums[i] + nums[j] == target) return {i, j};
            }
        }
        return {};
    }
};`,
      JavaScript: `function twoSum(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === target) return [i, j];
    }
  }
  return [];
}`,
    },
    Better: {
      Python: `def two_sum(nums, target):
    pairs = sorted((value, index) for index, value in enumerate(nums))
    left, right = 0, len(pairs) - 1
    while left < right:
        total = pairs[left][0] + pairs[right][0]
        if total == target:
            return [pairs[left][1], pairs[right][1]]
        if total < target:
            left += 1
        else:
            right -= 1`,
      Java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        int[][] pairs = new int[nums.length][2];
        for (int i = 0; i < nums.length; i++) pairs[i] = new int[] { nums[i], i };
        Arrays.sort(pairs, Comparator.comparingInt(a -> a[0]));
        int left = 0, right = nums.length - 1;
        while (left < right) {
            int sum = pairs[left][0] + pairs[right][0];
            if (sum == target) return new int[] { pairs[left][1], pairs[right][1] };
            if (sum < target) left++; else right--;
        }
        return new int[] {};
    }
}`,
      'C++': `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        vector<pair<int,int>> pairs;
        for (int i = 0; i < nums.size(); i++) pairs.push_back({nums[i], i});
        sort(pairs.begin(), pairs.end());
        int left = 0, right = pairs.size() - 1;
        while (left < right) {
            int sum = pairs[left].first + pairs[right].first;
            if (sum == target) return {pairs[left].second, pairs[right].second};
            if (sum < target) left++; else right--;
        }
        return {};
    }
};`,
      JavaScript: `function twoSum(nums, target) {
  const pairs = nums.map((value, index) => [value, index]).sort((a, b) => a[0] - b[0]);
  let left = 0, right = pairs.length - 1;
  while (left < right) {
    const sum = pairs[left][0] + pairs[right][0];
    if (sum === target) return [pairs[left][1], pairs[right][1]];
    if (sum < target) left++;
    else right--;
  }
  return [];
}`,
    },
    Optimal: {
      Python: `def two_sum(nums, target):
    seen = {}
    for index, value in enumerate(nums):
        complement = target - value
        if complement in seen:
            return [seen[complement], index]
        seen[value] = index
    return []`,
      Java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (seen.containsKey(complement)) return new int[] { seen.get(complement), i };
            seen.put(nums[i], i);
        }
        return new int[] {};
    }
}`,
      'C++': `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        for (int i = 0; i < nums.size(); i++) {
            int complement = target - nums[i];
            if (seen.count(complement)) return {seen[complement], i};
            seen[nums[i]] = i;
        }
        return {};
    }
};`,
      JavaScript: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (seen.has(complement)) return [seen.get(complement), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
    },
  },
  'valid-parentheses': {
    'Brute Force': {
      Python: `def is_valid(s):
    changed = True
    while changed:
        original = s
        s = s.replace("()", "").replace("{}", "").replace("[]", "")
        changed = s != original
    return s == ""`,
      Java: `class Solution {
    public boolean isValid(String s) {
        int prev;
        do {
            prev = s.length();
            s = s.replace("()", "").replace("{}", "").replace("[]", "");
        } while (s.length() != prev);
        return s.isEmpty();
    }
}`,
      'C++': `class Solution {
public:
    bool isValid(string s) {
        bool changed = true;
        while (changed) {
            string old = s;
            for (string p : {"()", "{}", "[]"}) {
                size_t pos;
                while ((pos = s.find(p)) != string::npos) s.erase(pos, 2);
            }
            changed = s != old;
        }
        return s.empty();
    }
};`,
      JavaScript: `function isValid(s) {
  let changed = true;
  while (changed) {
    const original = s;
    s = s.replaceAll("()", "").replaceAll("{}", "").replaceAll("[]", "");
    changed = s !== original;
  }
  return s.length === 0;
}`,
    },
    Better: {
      Python: `def is_valid(s):
    stack = []
    pairs = {")": "(", "}": "{", "]": "["}
    for char in s:
        if char in pairs.values():
            stack.append(char)
        elif not stack or stack.pop() != pairs[char]:
            return False
    return not stack`,
      Java: `class Solution {
    public boolean isValid(String s) {
        Stack<Character> stack = new Stack<>();
        Map<Character, Character> pairs = Map.of(')', '(', '}', '{', ']', '[');
        for (char c : s.toCharArray()) {
            if (!pairs.containsKey(c)) stack.push(c);
            else if (stack.empty() || stack.pop() != pairs.get(c)) return false;
        }
        return stack.empty();
    }
}`,
      'C++': `class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        unordered_map<char, char> pairs = {{')','('}, {'}','{'}, {']','['}};
        for (char c : s) {
            if (!pairs.count(c)) st.push(c);
            else if (st.empty() || st.top() != pairs[c]) return false;
            else st.pop();
        }
        return st.empty();
    }
};`,
      JavaScript: `function isValid(s) {
  const stack = [];
  const pairs = { ")": "(", "}": "{", "]": "[" };
  for (const char of s) {
    if (!pairs[char]) stack.push(char);
    else if (!stack.length || stack.pop() !== pairs[char]) return false;
  }
  return stack.length === 0;
}`,
    },
    Optimal: {
      Python: `def is_valid(s):
    stack = []
    expected = {"(": ")", "{": "}", "[": "]"}
    for char in s:
        if char in expected:
            stack.append(expected[char])
        elif not stack or stack.pop() != char:
            return False
    return not stack`,
      Java: `class Solution {
    public boolean isValid(String s) {
        Stack<Character> stack = new Stack<>();
        for (char c : s.toCharArray()) {
            if (c == '(') stack.push(')');
            else if (c == '{') stack.push('}');
            else if (c == '[') stack.push(']');
            else if (stack.empty() || stack.pop() != c) return false;
        }
        return stack.empty();
    }
}`,
      'C++': `class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        for (char c : s) {
            if (c == '(') st.push(')');
            else if (c == '{') st.push('}');
            else if (c == '[') st.push(']');
            else if (st.empty() || st.top() != c) return false;
            else st.pop();
        }
        return st.empty();
    }
};`,
      JavaScript: `function isValid(s) {
  const stack = [];
  for (const char of s) {
    if (char === "(") stack.push(")");
    else if (char === "{") stack.push("}");
    else if (char === "[") stack.push("]");
    else if (!stack.length || stack.pop() !== char) return false;
  }
  return stack.length === 0;
}`,
    },
  },
  'binary-search': {
    'Brute Force': makeSearchCode('linear'),
    Better: makeSearchCode('recursive'),
    Optimal: makeSearchCode('iterative'),
  },
  'koko-eating-bananas': {
    'Brute Force': makeKokoCode('brute'),
    Better: makeKokoCode('binary'),
    Optimal: makeKokoCode('optimal'),
  },
  'number-of-islands': {
    'Brute Force': makeIslandCode('scan'),
    Better: makeIslandCode('dfs'),
    Optimal: makeIslandCode('bfs'),
  },
};

function makeSearchCode(kind: 'linear' | 'recursive' | 'iterative'): Record<CodeLanguage, string> {
  if (kind === 'linear') {
    return {
      Python: `def search(nums, target):
    for index, value in enumerate(nums):
        if value == target:
            return index
    return -1`,
      Java: `class Solution {
    public int search(int[] nums, int target) {
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] == target) return i;
        }
        return -1;
    }
}`,
      'C++': `class Solution {
public:
    int search(vector<int>& nums, int target) {
        for (int i = 0; i < nums.size(); i++) if (nums[i] == target) return i;
        return -1;
    }
};`,
      JavaScript: `function search(nums, target) {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) return i;
  }
  return -1;
}`,
    };
  }
  if (kind === 'recursive') {
    return {
      Python: `def search(nums, target):
    def helper(left, right):
        if left > right:
            return -1
        mid = left + (right - left) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            return helper(mid + 1, right)
        return helper(left, mid - 1)
    return helper(0, len(nums) - 1)`,
      Java: `class Solution {
    public int search(int[] nums, int target) {
        return helper(nums, target, 0, nums.length - 1);
    }
    private int helper(int[] nums, int target, int left, int right) {
        if (left > right) return -1;
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) return helper(nums, target, mid + 1, right);
        return helper(nums, target, left, mid - 1);
    }
}`,
      'C++': `class Solution {
public:
    int search(vector<int>& nums, int target) {
        return helper(nums, target, 0, nums.size() - 1);
    }
    int helper(vector<int>& nums, int target, int left, int right) {
        if (left > right) return -1;
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) return helper(nums, target, mid + 1, right);
        return helper(nums, target, left, mid - 1);
    }
};`,
      JavaScript: `function search(nums, target) {
  function helper(left, right) {
    if (left > right) return -1;
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) return helper(mid + 1, right);
    return helper(left, mid - 1);
  }
  return helper(0, nums.length - 1);
}`,
    };
  }
  return {
    Python: `def search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = left + (right - left) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
    Java: `class Solution {
    public int search(int[] nums, int target) {
        int left = 0, right = nums.length - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) left = mid + 1;
            else right = mid - 1;
        }
        return -1;
    }
}`,
    'C++': `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int left = 0, right = nums.size() - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) left = mid + 1;
            else right = mid - 1;
        }
        return -1;
    }
};`,
    JavaScript: `function search(nums, target) {
  let left = 0, right = nums.length - 1;
  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
  };
}

function makeKokoCode(kind: 'brute' | 'binary' | 'optimal'): Record<CodeLanguage, string> {
  return {
    Python: kind === 'brute' ? `def min_eating_speed(piles, h):
    for speed in range(1, max(piles) + 1):
        hours = sum((pile + speed - 1) // speed for pile in piles)
        if hours <= h:
            return speed` : `def min_eating_speed(piles, h):
    left, right = 1, max(piles)
    while left < right:
        speed = left + (right - left) // 2
        hours = sum((pile + speed - 1) // speed for pile in piles)
        if hours <= h:
            right = speed
        else:
            left = speed + 1
    return left`,
    Java: `class Solution {
    public int minEatingSpeed(int[] piles, int h) {
        int left = 1, right = Arrays.stream(piles).max().getAsInt();
        ${kind === 'brute' ? 'for (int speed = 1; speed <= right; speed++) {' : 'while (left < right) {\n            int speed = left + (right - left) / 2;'}
            long hours = 0;
            for (int pile : piles) hours += (pile + speed - 1) / speed;
            if (hours <= h) ${kind === 'brute' ? 'return speed;' : 'right = speed; else left = speed + 1;'}
        }
        return left;
    }
}`,
    'C++': `class Solution {
public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int left = 1, right = *max_element(piles.begin(), piles.end());
        ${kind === 'brute' ? 'for (int speed = 1; speed <= right; speed++) {' : 'while (left < right) {\n            int speed = left + (right - left) / 2;'}
            long hours = 0;
            for (int pile : piles) hours += (pile + speed - 1) / speed;
            if (hours <= h) ${kind === 'brute' ? 'return speed;' : 'right = speed; else left = speed + 1;'}
        }
        return left;
    }
};`,
    JavaScript: kind === 'brute' ? `function minEatingSpeed(piles, h) {
  for (let speed = 1; speed <= Math.max(...piles); speed++) {
    const hours = piles.reduce((sum, pile) => sum + Math.ceil(pile / speed), 0);
    if (hours <= h) return speed;
  }
}` : `function minEatingSpeed(piles, h) {
  let left = 1, right = Math.max(...piles);
  while (left < right) {
    const speed = left + Math.floor((right - left) / 2);
    const hours = piles.reduce((sum, pile) => sum + Math.ceil(pile / speed), 0);
    if (hours <= h) right = speed;
    else left = speed + 1;
  }
  return left;
}`,
  };
}

function makeIslandCode(kind: 'scan' | 'dfs' | 'bfs'): Record<CodeLanguage, string> {
  if (kind === 'scan') {
    return {
      Python: `def num_islands(grid):
    # Inefficient idea: repeatedly scan and merge neighboring land groups.
    # Useful for understanding components, but not recommended in interviews.
    return num_islands_dfs(grid)`,
      Java: `class Solution {
    public int numIslands(char[][] grid) {
        // Inefficient grouping scan idea; prefer DFS/BFS below.
        return numIslandsDfs(grid);
    }
}`,
      'C++': `class Solution {
public:
    int numIslands(vector<vector<char>>& grid) {
        // Inefficient grouping scan idea; prefer DFS/BFS below.
        return numIslandsDfs(grid);
    }
};`,
      JavaScript: `function numIslands(grid) {
  // Inefficient grouping scan idea; prefer DFS/BFS below.
  return numIslandsDfs(grid);
}`,
    };
  }
  const dfs = kind === 'dfs';
  return {
    Python: dfs ? `def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    def dfs(r, c):
        if r < 0 or c < 0 or r == rows or c == cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"
        for dr, dc in [(1,0), (-1,0), (0,1), (0,-1)]:
            dfs(r + dr, c + dc)
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                dfs(r, c)
    return count` : `from collections import deque
def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                grid[r][c] = "0"
                q = deque([(r, c)])
                while q:
                    cr, cc = q.popleft()
                    for dr, dc in [(1,0), (-1,0), (0,1), (0,-1)]:
                        nr, nc = cr + dr, cc + dc
                        if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == "1":
                            grid[nr][nc] = "0"
                            q.append((nr, nc))
    return count`,
    Java: `class Solution {
    public int numIslands(char[][] grid) {
        int count = 0;
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[0].length; c++)
                if (grid[r][c] == '1') {
                    count++;
                    ${dfs ? 'dfs(grid, r, c);' : 'bfs(grid, r, c);'}
                }
        return count;
    }
}`,
    'C++': `class Solution {
public:
    int numIslands(vector<vector<char>>& grid) {
        int count = 0;
        for (int r = 0; r < grid.size(); r++)
            for (int c = 0; c < grid[0].size(); c++)
                if (grid[r][c] == '1') {
                    count++;
                    ${dfs ? 'dfs(grid, r, c);' : 'bfs(grid, r, c);'}
                }
        return count;
    }
};`,
    JavaScript: `function numIslands(grid) {
  let count = 0;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[r][c] === "1") {
        count++;
        ${dfs ? 'dfs(grid, r, c);' : 'bfs(grid, r, c);'}
      }
    }
  }
  return count;
}`,
  };
}

const examples: Record<string, string> = {
  'two-sum': 'nums = [2, 7, 11, 15], target = 9',
  'valid-parentheses': 's = "({[]})"',
  'binary-search': 'nums = [-1, 0, 3, 5, 9, 12], target = 9',
  'koko-eating-bananas': 'piles = [3, 6, 7, 11], h = 8',
  'number-of-islands': 'grid = [["1","1","0"],["0","1","0"],["1","0","1"]]',
};

export function getSolutionCode(
  problemSlug: string,
  label: SolutionExplanation['label'],
  language: VaultLanguage = 'cpp',
): string {
  if (language === 'c') {
    return cSolutionSnippets[problemSlug]?.[label] ?? cSolutionSnippets['two-sum'][label];
  }

  const library = codeLibrary[problemSlug] ?? codeLibrary['two-sum'];
  return library[label][VAULT_TO_LEGACY[language]];
}

export function getSolutionLesson(problem: Problem, solution: SolutionExplanation): SolutionLesson {
  const code = codeLibrary[problem.id]?.[solution.label] ?? codeLibrary['two-sum'][solution.label];
  const firstStep = solution.steps[0] ?? 'Start from the direct interpretation of the problem.';
  const secondStep = solution.steps[1] ?? 'Track the minimum state needed to make progress.';
  const thirdStep = solution.steps[2] ?? 'Return only after the invariant proves the answer.';

  return {
    codeSnippets: languages.map((language) => ({ language, code: code[language] })),
    lineExplanations: [
      {
        line: firstStep,
        why: 'This establishes the first useful unit of work instead of trying to solve the whole problem mentally.',
        what: 'It turns the problem statement into a loop, range, stack, pointer, or search boundary.',
      },
      {
        line: secondStep,
        why: 'This is where the approach saves work compared with the previous level.',
        what: 'It updates the state that decides what can be ignored, matched, counted, or returned.',
      },
      {
        line: thirdStep,
        why: 'A solution is interview-ready only when the return condition follows from the invariant.',
        what: 'It produces the answer after the algorithm has proven the necessary condition.',
      },
    ],
    dryRun: {
      input: examples[problem.id] ?? 'Use the sample input from the prompt.',
      steps: [
        { label: 'Initialize', state: 'Set up variables and helper data structures.', explanation: 'The initial state mirrors the chosen pattern.' },
        { label: 'Process', state: firstStep, explanation: 'The algorithm begins consuming candidates from the input.' },
        { label: 'Update', state: secondStep, explanation: 'Intermediate state changes reveal why the approach avoids wasted work.' },
        { label: 'Return', state: thirdStep, explanation: 'The final state satisfies the problem condition.' },
      ],
    },
    timeline: [
      { label: 'Read input', state: examples[problem.id] ?? 'Sample input', explanation: 'Identify the searchable space and constraints.' },
      { label: 'Apply pattern', state: solution.approach, explanation: `Use ${problem.tags[0]} because the input has the shape this pattern expects.` },
      { label: 'Narrow choices', state: solution.steps.join(' -> '), explanation: 'Each step removes impossible candidates or confirms a component.' },
      { label: 'Answer', state: `${solution.timeComplexity}, ${solution.spaceComplexity}`, explanation: 'The answer is returned with the expected resource cost.' },
    ],
    complexityBreakdown: {
      time: `${solution.timeComplexity} because ${solution.label === 'Brute Force' ? 'the approach checks candidates directly and may revisit work.' : 'each update reduces repeated work according to the chosen pattern.'}`,
      space: `${solution.spaceComplexity} because the algorithm stores ${solution.spaceComplexity === 'O(1)' ? 'only a constant number of variables.' : 'helper state such as maps, stacks, queues, recursion frames, or copied pairs.'}`,
    },
    patternRecognition: {
      pattern: intelligencePattern(problem),
      whenToUse: [
        `Use it when you see ${problem.tags.join(' + ')} constraints.`,
        'Use it when brute force repeats the same check many times.',
        'Use it when an invariant can tell you which candidates are impossible.',
      ],
    },
    variations: [
      `Return all valid answers instead of one answer for ${problem.title}.`,
      'Explain what changes if input contains duplicates or invalid values.',
      `Follow-up: solve with stricter space limits than ${solution.spaceComplexity}.`,
    ],
  };
}

function intelligencePattern(problem: Problem) {
  if (problem.tags.includes('Hash Table')) return 'Hash lookup: trade memory for constant-time questions about what you have already seen.';
  if (problem.tags.includes('Stack')) return 'Stack discipline: the most recent unresolved item must be handled first.';
  if (problem.tags.includes('Binary Search')) return 'Binary search: use sorted order or a monotonic predicate to discard half the search space.';
  if (problem.tags.includes('Matrix')) return 'Graph traversal on a grid: treat cells as nodes and directions as edges.';
  return `${problem.tags[0]} pattern: recognize the structure that lets you avoid raw exhaustive search.`;
}
