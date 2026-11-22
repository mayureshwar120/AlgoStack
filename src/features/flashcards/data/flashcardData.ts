import { FlashcardDeck } from '../types';

export const mockDecks: FlashcardDeck[] = [
  {
    id: 'arrays',
    name: 'Arrays',
    iconName: 'database',
    problems: [
      {
        id: 'two-sum',
        title: 'Two Sum',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'ts-1',
            question: 'How do you find two numbers that sum to a target with O(N) time complexity?',
            answer: 'Use a hash map to store visited element values and their indices. During traversal, compute the target complement (target - current). If it exists in the map, return the saved index and the current index.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(N)',
            code: {
              cpp: `vector<int> twoSum(vector<int>& nums, int target) {\n    unordered_map<int, int> seen;\n    for (int i = 0; i < nums.size(); ++i) {\n        int comp = target - nums[i];\n        if (seen.count(comp)) return {seen[comp], i};\n        seen[nums[i]] = i;\n    }\n    return {};\n}`,
              python: `def twoSum(nums: list[int], target: int) -> list[int]:\n    seen = {}\n    for i, num in enumerate(nums):\n        comp = target - num\n        if comp in seen:\n            return [seen[comp], i]\n        seen[num] = i\n    return []`,
              java: `public int[] twoSum(int[] nums, int target) {\n    Map<Integer, Integer> seen = new HashMap<>();\n    for (int i = 0; i < nums.length; i++) {\n        int comp = target - nums[i];\n        if (seen.containsKey(comp)) {\n            return new int[] { seen.get(comp), i };\n        }\n        seen.put(nums[i], i);\n    }\n    return new int[0];\n}`,
              c: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    // HashMap simulation not trivial in pure C without struct/libs.\n    // Showing brute-force or structure context for pure C.\n    *returnSize = 2;\n    int* res = (int*)malloc(2 * sizeof(int));\n    for(int i = 0; i < numsSize; i++) {\n        for(int j = i + 1; j < numsSize; j++) {\n            if(nums[i] + nums[j] == target) {\n                res[0] = i; res[1] = j;\n                return res;\n            }\n        }\n    }\n    *returnSize = 0;\n    return NULL;\n}`
            }
          },
          {
            id: 'ts-2',
            question: 'Why does the sorted two-pointer approach not work directly if indices need to be returned?',
            answer: 'Sorting changes the elements positions. Once sorted, the original index of each value is lost unless you sort pairs of {val, original_index} together first.',
            timeComplexity: 'O(N log N)',
            spaceComplexity: 'O(N) (to store index pairs)',
            code: {
              cpp: `// Requires tracking index pairs first:\nvector<pair<int, int>> indexedNums;\nfor(int i = 0; i < nums.size(); ++i) indexedNums.push_back({nums[i], i});\nsort(indexedNums.begin(), indexedNums.end());\n// Now run 2-pointer scan...`,
              python: `# Store original indices before sort:\nindexed = sorted([(val, i) for i, val in enumerate(nums)])\n# run 2-pointer scan on 'indexed'...`,
              java: `// Box and sort pairs:\nint[][] indexed = new int[nums.length][2];\nfor(int i=0; i<nums.length; i++) {\n    indexed[i] = new int[] {nums[i], i};\n}\nArrays.sort(indexed, (a, b) -> Integer.compare(a[0], b[0]));`,
              c: `// Implement custom helper struct for qsort:\ntypedef struct {\n    int val;\n    int orig_idx;\n} NumPair;\n// Run qsort on NumPair array...`
            }
          }
        ]
      },
      {
        id: 'max-subarray',
        title: 'Maximum Subarray',
        difficulty: 'Medium',
        flashcards: [
          {
            id: 'ms-1',
            question: "Explain Kadane's Algorithm for finding maximum subarray sum.",
            answer: 'At each position, compute the maximum subarray sum ending at that position: either start a new subarray at the current element, or extend the previous subarray sum. Keep tracking the maximum sum seen so far.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(1)',
            code: {
              cpp: `int maxSubArray(vector<int>& nums) {\n    int res = nums[0], cur = nums[0];\n    for(int i = 1; i < nums.size(); ++i) {\n        cur = max(nums[i], cur + nums[i]);\n        res = max(res, cur);\n    }\n    return res;\n}`,
              python: `def maxSubArray(nums: list[int]) -> int:\n    res = cur = nums[0]\n    for i in range(1, len(nums)):\n        cur = max(nums[i], cur + nums[i])\n        res = max(res, cur)\n    return res`,
              java: `public int maxSubArray(int[] nums) {\n    int res = nums[0], cur = nums[0];\n    for(int i = 1; i < nums.length; i++) {\n        cur = Math.max(nums[i], cur + nums[i]);\n        res = Math.max(res, cur);\n    }\n    return res;\n}`,
              c: `int maxSubArray(int* nums, int numsSize) {\n    int res = nums[0], cur = nums[0];\n    for(int i = 1; i < numsSize; i++) {\n        int sum = cur + nums[i];\n        cur = (nums[i] > sum) ? nums[i] : sum;\n        if(cur > res) res = cur;\n    }\n    return res;\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'strings',
    name: 'Strings',
    iconName: 'type',
    problems: [
      {
        id: 'valid-anagram',
        title: 'Valid Anagram',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'va-1',
            question: 'How do you check if string t is an anagram of s in O(1) extra space (assuming lowercase alphabets)?',
            answer: 'Use a fixed-size frequency array of 26 integers. Increment count for character occurrences in s, and decrement for t. If any score at the end is not zero, they are not anagrams.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(1) (size 26 array)',
            code: {
              cpp: `bool isAnagram(string s, string t) {\n    if (s.length() != t.length()) return false;\n    int counts[26] = {0};\n    for (int i = 0; i < s.length(); ++i) {\n        counts[s[i] - 'a']++;\n        counts[t[i] - 'a']--;\n    }\n    for (int count : counts) {\n        if (count != 0) return false;\n    }\n    return true;\n}`,
              python: `def isAnagram(s: str, t: str) -> bool:\n    if len(s) != len(t): return False\n    count = [0] * 26\n    for char_s, char_t in zip(s, t):\n        count[ord(char_s) - 97] += 1\n        count[ord(char_t) - 97] -= 1\n    return all(c == 0 for c in count)`,
              java: `public boolean isAnagram(String s, String t) {\n    if (s.length() != t.length()) return false;\n    int[] counts = new int[26];\n    for (int i = 0; i < s.length(); i++) {\n        counts[s.charAt(i) - 'a']++;\n        counts[t.charAt(i) - 'a']--;\n    }\n    for (int cnt : counts) {\n        if (cnt != 0) return false;\n    }\n    return true;\n}`,
              c: `bool isAnagram(char* s, char* t) {\n    int len_s = strlen(s), len_t = strlen(t);\n    if (len_s != len_t) return false;\n    int counts[26] = {0};\n    for(int i = 0; i < len_s; i++) {\n        counts[s[i] - 'a']++;\n        counts[t[i] - 'a']--;\n    }\n    for(int i = 0; i < 26; i++) {\n        if(counts[i] != 0) return false;\n    }\n    return true;\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'hashmap',
    name: 'HashMap',
    iconName: 'hash',
    problems: [
      {
        id: 'group-anagrams',
        title: 'Group Anagrams',
        difficulty: 'Medium',
        flashcards: [
          {
            id: 'ga-1',
            question: 'What is the optimal key representation for grouping anagrams?',
            answer: 'Either a sorted version of each string, or a character-frequency count converted into a serialized string delimiter representation (e.g. "#1#0#2..."). The hashed key maps to a list of original strings.',
            timeComplexity: 'O(N * K log K) or O(N * K) where K is max string length',
            spaceComplexity: 'O(N * K)',
            code: {
              cpp: `vector<vector<string>> groupAnagrams(vector<string>& strs) {\n    unordered_map<string, vector<string>> groups;\n    for (string& s : strs) {\n        string key = s;\n        sort(key.begin(), key.end());\n        groups[key].push_back(s);\n    }\n    vector<vector<string>> ans;\n    for (auto& pair : groups) ans.push_back(pair.second);\n    return ans;\n}`,
              python: `def groupAnagrams(strs: list[str]) -> list[list[str]]:\n    groups = collections.defaultdict(list)\n    for s in strs:\n        key = "".join(sorted(s))\n        groups[key].append(s)\n    return list(groups.values())`,
              java: `public List<List<String>> groupAnagrams(String[] strs) {\n    Map<String, List<String>> groups = new HashMap<>();\n    for (String s : strs) {\n        char[] ca = s.toCharArray();\n        Arrays.sort(ca);\n        String key = String.valueOf(ca);\n        if (!groups.containsKey(key)) groups.put(key, new ArrayList<>());\n        groups.get(key).add(s);\n    }\n    return new ArrayList<>(groups.values());\n}`,
              c: `// Standard approach in C requires sorting strings individual\n// characters and deploying custom buckets/trie hash systems.`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'linkedlist',
    name: 'Linked List',
    iconName: 'git-commit',
    problems: [
      {
        id: 'reverse-list',
        title: 'Reverse Linked List',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'rl-1',
            question: 'How do you reverse a singly linked list iteratively?',
            answer: 'Track three pointers: prev (null), curr (head), and nextNode (null). In a loop, store curr.next in nextNode, re-point curr.next to prev, update prev to curr, and advance curr to nextNode.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(1)',
            code: {
              cpp: `ListNode* reverseList(ListNode* head) {\n    ListNode* prev = nullptr;\n    ListNode* curr = head;\n    while(curr) {\n        ListNode* nextNode = curr->next;\n        curr->next = prev;\n        prev = curr;\n        curr = nextNode;\n    }\n    return prev;\n}`,
              python: `def reverseList(head: ListNode) -> ListNode:\n    prev, curr = None, head\n    while curr:\n        nxt = curr.next\n        curr.next = prev\n        prev = curr\n        curr = nxt\n    return prev`,
              java: `public ListNode reverseList(ListNode head) {\n    ListNode prev = null;\n    ListNode curr = head;\n    while (curr != null) {\n        ListNode nextNode = curr.next;\n        curr.next = prev;\n        prev = curr;\n        curr = nextNode;\n    }\n    return prev;\n}`,
              c: `struct ListNode* reverseList(struct ListNode* head) {\n    struct ListNode* prev = NULL;\n    struct ListNode* curr = head;\n    while(curr != NULL) {\n        struct ListNode* nextNode = curr->next;\n        curr->next = prev;\n        prev = curr;\n        curr = nextNode;\n    }\n    return prev;\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'stack',
    name: 'Stack',
    iconName: 'square-stack',
    problems: [
      {
        id: 'valid-parentheses',
        title: 'Valid Parentheses',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'vp-1',
            question: 'How does a Stack evaluate nested tags and bracket symmetries?',
            answer: 'Iterate through string s. Push closing bracket equivalents to the stack whenever an open bracket is spotted. When a closing bracket is spotted, pop the stack and verify matching. Stack must be empty at the end.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(N)',
            code: {
              cpp: `bool isValid(string s) {\n    stack<char> st;\n    for(char c : s) {\n        if(c == '(') st.push(')');\n        else if(c == '{') st.push('}');\n        else if(c == '[') st.push(']');\n        else {\n            if(st.empty() || st.top() != c) return false;\n            st.pop();\n        }\n    }\n    return st.empty();\n}`,
              python: `def isValid(s: str) -> bool:\n    st = []\n    mapping = {")": "(", "}": "{", "]": "["}\n    for char in s:\n        if char in mapping:\n            top = st.pop() if st else '#'\n            if mapping[char] != top: return False\n        else:\n            st.append(char)\n    return not st`,
              java: `public boolean isValid(String s) {\n    Stack<Character> st = new Stack<>();\n    for (char c : s.toCharArray()) {\n        if (c == \'(\') st.push(\')\');\n        else if (c == \'{\') st.push(\'}\');\n        else if (c == \'[\') st.push(\']\');\n        else {\n            if (st.isEmpty() || st.pop() != c) return false;\n        }\n    }\n    return st.isEmpty();\n}`,
              c: `bool isValid(char* s) {\n    int len = strlen(s);\n    char* st = (char*)malloc(len);\n    int top = -1;\n    for(int i = 0; i < len; i++) {\n        char c = s[i];\n        if(c == '(') st[++top] = ')';\n        else if(c == '{') st[++top] = '}';\n        else if(c == '[') st[++top] = ']';\n        else {\n            if(top < 0 || st[top--] != c) { free(st); return false; }\n        }\n    }\n    bool valid = (top == -1);\n    free(st);\n    return valid;\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'queue',
    name: 'Queue',
    iconName: 'circle-dot',
    problems: [
      {
        id: 'queue-using-stacks',
        title: 'Implement Queue using Stacks',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'qs-1',
            question: 'How do you implement a First-In-First-Out (FIFO) queue using two stacks?',
            answer: 'Use stack s1 for input pushes, and s2 for output pops. When popping/peeking, if s2 is empty, transfer all elements of s1 to s2, reversing their order to yield FIFO.',
            timeComplexity: 'Amortized O(1) for pop/peek, O(1) push',
            spaceComplexity: 'O(N)',
            code: {
              cpp: `class MyQueue {\n    stack<int> s1, s2;\npublic:\n    void push(int x) { s1.push(x); }\n    int pop() {\n        int res = peek();\n        s2.pop();\n        return res;\n    }\n    int peek() {\n        if (s2.empty()) {\n            while (!s1.empty()) { s2.push(s1.top()); s1.pop(); }\n        }\n        return s2.top();\n    }\n    bool empty() { return s1.empty() && s2.empty(); }\n};`,
              python: `class MyQueue:\n    def __init__(self):\n        self.s1, self.s2 = [], []\n    def push(self, x: int) -> None:\n        self.s1.append(x)\n    def pop(self) -> int:\n        self.peek()\n        return self.s2.pop()\n    def peek(self) -> int:\n        if not self.s2:\n            while self.s1: self.s2.append(self.s1.pop())\n        return self.s2[-1]\n    def empty(self) -> bool:\n        return not self.s1 and not self.s2`,
              java: `class MyQueue {\n    Stack<Integer> s1 = new Stack<>();\n    Stack<Integer> s2 = new Stack<>();\n    public void push(int x) { s1.push(x); }\n    public int pop() {\n        peek();\n        return s2.pop();\n    }\n    public int peek() {\n        if (s2.isEmpty()) {\n            while (!s1.isEmpty()) s2.push(s1.pop());\n        }\n        return s2.peek();\n    }\n    public boolean empty() { return s1.isEmpty() && s2.isEmpty(); }\n}`,
              c: `// Pure C requires allocating two integer array stacks and index trackers.`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'trees',
    name: 'Trees',
    iconName: 'trees',
    problems: [
      {
        id: 'invert-tree',
        title: 'Invert Binary Tree',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'it-1',
            question: 'What is the base case and recurrence relation for inverting a binary tree?',
            answer: 'Base case: If node is NULL, return. Else, recursively swap the left and right children and return head.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(H) recursion height stack space',
            code: {
              cpp: `TreeNode* invertTree(TreeNode* root) {\n    if(!root) return nullptr;\n    swap(root->left, root->right);\n    invertTree(root->left);\n    invertTree(root->right);\n    return root;\n}`,
              python: `def invertTree(root: TreeNode) -> TreeNode:\n    if not root: return None\n    root.left, root.right = root.right, root.left\n    invertTree(root.left)\n    invertTree(root.right)\n    return root`,
              java: `public TreeNode invertTree(TreeNode root) {\n    if (root == null) return null;\n    TreeNode temp = root.left;\n    root.left = root.right;\n    root.right = temp;\n    invertTree(root.left);\n    invertTree(root.right);\n    return root;\n}`,
              c: `struct TreeNode* invertTree(struct TreeNode* root) {\n    if(!root) return NULL;\n    struct TreeNode* temp = root->left;\n    root->left = root->right;\n    root->right = temp;\n    invertTree(root->left);\n    invertTree(root->right);\n    return root;\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'graphs',
    name: 'Graphs',
    iconName: 'network',
    problems: [
      {
        id: 'num-islands',
        title: 'Number of Islands',
        difficulty: 'Medium',
        flashcards: [
          {
            id: 'ni-1',
            question: 'How do you run DFS to count connected grid cells?',
            answer: 'Traverse grid. Whenever "1" (land) is hit, increment island counter and spawn a recursive DFS scanning top, bottom, left, right, marking visited land cells as "0" to prevent double-counting.',
            timeComplexity: 'O(M * N)',
            spaceComplexity: 'O(M * N) recursion stack space in worst cases',
            code: {
              cpp: `void dfs(vector<vector<char>>& grid, int r, int c) {\n    if(r < 0 || r >= grid.size() || c < 0 || c >= grid[0].size() || grid[r][c] == '0') return;\n    grid[r][c] = '0'; // Sink island\n    dfs(grid, r+1, c); dfs(grid, r-1, c);\n    dfs(grid, r, c+1); dfs(grid, r, c-1);\n}\nint numIslands(vector<vector<char>>& grid) {\n    int count = 0;\n    for(int r = 0; r < grid.size(); ++r) {\n        for(int c = 0; c < grid[0].size(); ++c) {\n            if(grid[r][c] == '1') { count++; dfs(grid, r, c); }\n        }\n    }\n    return count;\n}`,
              python: `def numIslands(grid: list[list[str]]) -> int:\n    if not grid: return 0\n    rows, cols, count = len(grid), len(grid[0]), 0\n    def dfs(r, c):\n        if r<0 or r>=rows or c<0 or c>=cols or grid[r][c] == "0": return\n        grid[r][c] = "0"\n        dfs(r+1, c); dfs(r-1, c); dfs(r, c+1); dfs(r, c-1)\n    for r in range(rows):\n        for c in range(cols):\n            if grid[r][c] == "1":\n                count += 1; dfs(r, c)\n    return count`,
              java: `public int numIslands(char[][] grid) {\n    int count = 0;\n    for (int r = 0; r < grid.length; r++) {\n        for (int c = 0; c < grid[0].length; c++) {\n            if (grid[r][c] == \'1\') {\n                count++;\n                dfs(grid, r, c);\n            }\n        }\n    }\n    return count;\n}\nprivate void dfs(char[][] grid, int r, int c) {\n    if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length || grid[r][c] == \'0\') return;\n    grid[r][c] = \'0\';\n    dfs(grid, r + 1, c); dfs(grid, r - 1, c);\n    dfs(grid, r, c + 1); dfs(grid, r, c - 1);\n}`,
              c: `void dfs(char** grid, int gridRowSize, int gridColSize, int r, int c) {\n    if (r < 0 || r >= gridRowSize || c < 0 || c >= gridColSize || grid[r][c] == '0') return;\n    grid[r][c] = '0';\n    dfs(grid, gridRowSize, gridColSize, r + 1, c);\n    dfs(grid, gridRowSize, gridColSize, r - 1, c);\n    dfs(grid, gridRowSize, gridColSize, r, c + 1);\n    dfs(grid, gridRowSize, gridColSize, r, c - 1);\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'heap',
    name: 'Heap',
    iconName: 'folder-kanban',
    problems: [
      {
        id: 'kth-largest',
        title: 'Kth Largest Element',
        difficulty: 'Medium',
        flashcards: [
          {
            id: 'kl-1',
            question: 'How do you find the Kth largest element using a Min-Heap of size K?',
            answer: 'Iterate through the array. Keep pushing elements to the min-heap. Once heap size exceeds K, pop the smallest element. The top of the heap is the Kth largest element when done.',
            timeComplexity: 'O(N log K)',
            spaceComplexity: 'O(K)',
            code: {
              cpp: `int findKthLargest(vector<int>& nums, int k) {\n    priority_queue<int, vector<int>, greater<int>> minH;\n    for(int num : nums) {\n        minH.push(num);\n        if(minH.size() > k) minH.pop();\n    }\n    return minH.top();\n}`,
              python: `import heapq\ndef findKthLargest(nums: list[int], k: int) -> int:\n    minH = []\n    for num in nums:\n        heapq.heappush(minH, num)\n        if len(minH) > k:\n            heapq.heappop(minH)\n    return minH[0]`,
              java: `public int findKthLargest(int[] nums, int k) {\n    PriorityQueue<Integer> minH = new PriorityQueue<>();\n    for (int num : nums) {\n        minH.add(num);\n        if (minH.size() > k) minH.poll();\n    }\n    return minH.peek();\n}`,
              c: `// Pure C requires implementing helper heap functions (heapifyUp / heapifyDown).`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'greedy',
    name: 'Greedy',
    iconName: 'compass',
    problems: [
      {
        id: 'jump-game',
        title: 'Jump Game',
        difficulty: 'Medium',
        flashcards: [
          {
            id: 'jg-1',
            question: 'What greedy invariant helps check if you can reach the end index in Jump Game?',
            answer: 'Track the maximum index you can reach so far. Loop through the array; if current index is greater than max_reachable, return false. Otherwise, update max_reachable = max(max_reachable, i + nums[i]). Return true if max_reachable >= last_index.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(1)',
            code: {
              cpp: `bool canJump(vector<int>& nums) {\n    int maxReach = 0;\n    for(int i = 0; i < nums.size(); ++i) {\n        if(i > maxReach) return false;\n        maxReach = max(maxReach, i + nums[i]);\n    }\n    return true;\n}`,
              python: `def canJump(nums: list[int]) -> bool:\n    maxReach = 0\n    for i, num in enumerate(nums):\n        if i > maxReach: return False\n        maxReach = max(maxReach, i + num)\n    return True`,
              java: `public boolean canJump(int[] nums) {\n    int maxReach = 0;\n    for (int i = 0; i < nums.length; i++) {\n        if (i > maxReach) return false;\n        maxReach = Math.max(maxReach, i + nums[i]);\n    }\n    return true;\n}`,
              c: `bool canJump(int* nums, int numsSize) {\n    int maxReach = 0;\n    for(int i = 0; i < numsSize; i++) {\n        if (i > maxReach) return false;\n        int reach = i + nums[i];\n        if (reach > maxReach) maxReach = reach;\n    }\n    return true;\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'dynamic-programming',
    name: 'Dynamic Programming',
    iconName: 'shuffle',
    problems: [
      {
        id: 'climbing-stairs',
        title: 'Climbing Stairs',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'cs-1',
            question: 'How is Climbing Stairs identical to Fibonacci number calculation?',
            answer: 'To reach step n, you must take 1 step from (n-1) or 2 steps from (n-2). Hence, ways(n) = ways(n-1) + ways(n-2), starting with ways(1)=1 and ways(2)=2.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(1) (storing only last two values)',
            code: {
              cpp: `int climbStairs(int n) {\n    if (n <= 2) return n;\n    int prev1 = 2, prev2 = 1;\n    for(int i=3; i<=n; ++i) {\n        int cur = prev1 + prev2;\n        prev2 = prev1;\n        prev1 = cur;\n    }\n    return prev1;\n}`,
              python: `def climbStairs(n: int) -> int:\n    if n <= 2: return n\n    prev1, prev2 = 2, 1\n    for i in range(3, n + 1):\n        prev1, prev2 = prev1 + prev2, prev1\n    return prev1`,
              java: `public int climbStairs(int n) {\n    if (n <= 2) return n;\n    int prev1 = 2, prev2 = 1;\n    for (int i = 3; i <= n; i++) {\n        int cur = prev1 + prev2;\n        prev2 = prev1;\n        prev1 = cur;\n    }\n    return prev1;\n}`,
              c: `int climbStairs(int n) {\n    if (n <= 2) return n;\n    int prev1 = 2, prev2 = 1;\n    for(int i=3; i<=n; ++i) {\n        int cur = prev1 + prev2;\n        prev2 = prev1;\n        prev1 = cur;\n    }\n    return prev1;\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'backtracking',
    name: 'Backtracking',
    iconName: 'git-merge',
    problems: [
      {
        id: 'permutations',
        title: 'Permutations',
        difficulty: 'Medium',
        flashcards: [
          {
            id: 'pm-1',
            question: 'How do you generate permutations recursively via elements swap?',
            answer: 'Use backtracking. Recursively swap the current element at index `start` with every other index in the selection list. Recurse for index `start + 1`, and then backtrack by swapping them back.',
            timeComplexity: 'O(N * N!)',
            spaceComplexity: 'O(N) stack space',
            code: {
              cpp: `void backtrack(vector<int>& nums, int start, vector<vector<int>>& ans) {\n    if(start == nums.size()) {\n        ans.push_back(nums);\n        return;\n    }\n    for(int i=start; i<nums.size(); ++i) {\n        swap(nums[start], nums[i]);\n        backtrack(nums, start + 1, ans);\n        swap(nums[start], nums[i]);\n    }\n}`,
              python: `def permute(nums: list[int]) -> list[list[int]]:\n    ans = []\n    def backtrack(start):\n        if start == len(nums):\n            ans.append(nums[:])\n            return\n        for i in range(start, len(nums)):\n            nums[start], nums[i] = nums[i], nums[start]\n            backtrack(start + 1)\n            nums[start], nums[i] = nums[i], nums[start]\n    backtrack(0)\n    return ans`,
              java: `private void backtrack(int[] nums, int start, List<List<Integer>> ans) {\n    if (start == nums.length) {\n        List<Integer> list = new ArrayList<>();\n        for(int n: nums) list.add(n);\n        ans.add(list);\n        return;\n    }\n    for (int i = start; i < nums.length; i++) {\n        swap(nums, start, i);\n        backtrack(nums, start + 1, ans);\n        swap(nums, start, i);\n    }\n}`,
              c: `// Requires recursive swap helper and array reallocation for result buckets.`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'slidingwindow',
    name: 'Sliding Window',
    iconName: 'layers',
    problems: [
      {
        id: 'best-time-stock',
        title: 'Best Time to Buy and Sell Stock',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'bs-1',
            question: 'How do you check maximum profit in one loop?',
            answer: 'Track the minimum price seen so far. At each step, compute local profit (current_price - minimum_price), and update the maximum profit if it exceeds the record.',
            timeComplexity: 'O(N)',
            spaceComplexity: 'O(1)',
            code: {
              cpp: `int maxProfit(vector<int>& prices) {\n    int minPrice = INT_MAX, maxP = 0;\n    for(int p : prices) {\n        minPrice = min(minPrice, p);\n        maxP = max(maxP, p - minPrice);\n    }\n    return maxP;\n}`,
              python: `def maxProfit(prices: list[int]) -> int:\n    min_price = float('inf')\n    max_p = 0\n    for p in prices:\n        min_price = min(min_price, p)\n        max_p = max(max_p, p - min_price)\n    return max_p`,
              java: `public int maxProfit(int[] prices) {\n    int minPrice = Integer.MAX_VALUE;\n    int maxP = 0;\n    for (int p : prices) {\n        minPrice = Math.min(minPrice, p);\n        maxP = Math.max(maxP, p - minPrice);\n    }\n    return maxP;\n}`,
              c: `int maxProfit(int* prices, int pricesSize) {\n    int minPrice = 1e9, maxP = 0;\n    for(int i=0; i<pricesSize; i++) {\n        if (prices[i] < minPrice) minPrice = prices[i];\n        int profit = prices[i] - minPrice;\n        if (profit > maxP) maxP = profit;\n    }\n    return maxP;\n}`
            }
          }
        ]
      }
    ]
  },
  {
    id: 'binarysearch',
    name: 'Binary Search',
    iconName: 'search',
    problems: [
      {
        id: 'binary-search',
        title: 'Binary Search',
        difficulty: 'Easy',
        flashcards: [
          {
            id: 'bs-search-1',
            question: 'Why perform mid = low + (high - low) / 2 instead of (low + high) / 2?',
            answer: 'To prevent integer overflow errors. If low and high are large integer values, (low + high) can exceed the maximum range limit of a 32-bit signed integer.',
            timeComplexity: 'O(1)',
            spaceComplexity: 'O(1)',
            code: {
              cpp: `int search(vector<int>& nums, int target) {\n    int low = 0, high = nums.size() - 1;\n    while(low <= high) {\n        int mid = low + (high - low) / 2;\n        if(nums[mid] == target) return mid;\n        else if(nums[mid] < target) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}`,
              python: `def search(nums: list[int], target: int) -> int:\n    low, high = 0, len(nums) - 1\n    while low <= high:\n        mid = low + (high - low) // 2\n        if nums[mid] == target:\n            return mid\n        elif nums[mid] < target:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1`,
              java: `public int search(int[] nums, int target) {\n    int low = 0, high = nums.length - 1;\n    while (low <= high) {\n        int mid = low + (high - low) / 2;\n        if (nums[mid] == target) return mid;\n        else if (nums[mid] < target) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}`,
              c: `int search(int* nums, int numsSize, int target) {\n    int low = 0, high = numsSize - 1;\n    while(low <= high) {\n        int mid = low + (high - low) / 2;\n        if(nums[mid] == target) return mid;\n        else if(nums[mid] < target) low = mid + 1;\n        else high = mid - 1;\n    }\n    return -1;\n}`
            }
          }
        ]
      }
    ]
  }
];
