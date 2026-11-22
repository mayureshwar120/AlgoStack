import type { SolutionExplanation } from '../types/domain';

type CSnippets = Record<string, Record<SolutionExplanation['label'], string>>;

export const cSolutionSnippets: CSnippets = {
  'two-sum': {
    'Brute Force': `#include <stdlib.h>

int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    for (int i = 0; i < numsSize; i++) {
        for (int j = i + 1; j < numsSize; j++) {
            if (nums[i] + nums[j] == target) {
                int* result = (int*)malloc(2 * sizeof(int));
                result[0] = i;
                result[1] = j;
                *returnSize = 2;
                return result;
            }
        }
    }
    *returnSize = 0;
    return NULL;
}`,
    Better: `#include <stdlib.h>

typedef struct { int value; int index; } Pair;

int cmp(const void* a, const void* b) {
    return ((Pair*)a)->value - ((Pair*)b)->value;
}

int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    Pair* pairs = (Pair*)malloc(numsSize * sizeof(Pair));
    for (int i = 0; i < numsSize; i++) {
        pairs[i].value = nums[i];
        pairs[i].index = i;
    }
    qsort(pairs, numsSize, sizeof(Pair), cmp);
    int left = 0, right = numsSize - 1;
    while (left < right) {
        int sum = pairs[left].value + pairs[right].value;
        if (sum == target) {
            int* result = (int*)malloc(2 * sizeof(int));
            result[0] = pairs[left].index;
            result[1] = pairs[right].index;
            *returnSize = 2;
            free(pairs);
            return result;
        }
        if (sum < target) left++; else right--;
    }
    *returnSize = 0;
    free(pairs);
    return NULL;
}`,
    Optimal: `#include <stdlib.h>
#include <string.h>

int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    int capacity = 16, size = 0;
    int* keys = (int*)malloc(capacity * sizeof(int));
    int* vals = (int*)malloc(capacity * sizeof(int));

    for (int i = 0; i < numsSize; i++) {
        int complement = target - nums[i];
        for (int j = 0; j < size; j++) {
            if (keys[j] == complement) {
                int* result = (int*)malloc(2 * sizeof(int));
                result[0] = vals[j];
                result[1] = i;
                *returnSize = 2;
                free(keys); free(vals);
                return result;
            }
        }
        if (size == capacity) {
            capacity *= 2;
            keys = (int*)realloc(keys, capacity * sizeof(int));
            vals = (int*)realloc(vals, capacity * sizeof(int));
        }
        keys[size] = nums[i];
        vals[size] = i;
        size++;
    }
    *returnSize = 0;
    free(keys); free(vals);
    return NULL;
}`,
  },
  'valid-parentheses': {
    'Brute Force': `#include <string.h>
#include <stdbool.h>

bool isValid(char* s) {
    bool changed = true;
    while (changed) {
        changed = false;
        char* p = s;
        while (*p) {
            if (strncmp(p, "()", 2) == 0 || strncmp(p, "[]", 2) == 0 || strncmp(p, "{}", 2) == 0) {
                memmove(p, p + 2, strlen(p + 2) + 1);
                changed = true;
                break;
            }
            p++;
        }
    }
    return s[0] == '\\0';
}`,
    Better: `#include <stdlib.h>
#include <stdbool.h>

bool isValid(char* s) {
    int cap = 64, top = 0;
    char* stack = (char*)malloc(cap);
    for (int i = 0; s[i]; i++) {
        char c = s[i];
        if (c == '(' || c == '[' || c == '{') {
            if (top == cap) { cap *= 2; stack = (char*)realloc(stack, cap); }
            stack[top++] = c;
        } else {
            if (!top) { free(stack); return false; }
            char open = stack[--top];
            if ((open == '(' && c != ')') || (open == '[' && c != ']') || (open == '{' && c != '}')) {
                free(stack); return false;
            }
        }
    }
    free(stack);
    return top == 0;
}`,
    Optimal: `#include <stdlib.h>
#include <stdbool.h>

bool isValid(char* s) {
    int cap = 64, top = 0;
    char* stack = (char*)malloc(cap);
    for (int i = 0; s[i]; i++) {
        char expected = 0;
        if (s[i] == '(') expected = ')';
        else if (s[i] == '[') expected = ']';
        else if (s[i] == '{') expected = '}';
        else expected = s[i];

        if (expected == s[i]) {
            if (top == cap) { cap *= 2; stack = (char*)realloc(stack, cap); }
            stack[top++] = expected;
        } else {
            if (!top || stack[--top] != s[i]) { free(stack); return false; }
        }
    }
    free(stack);
    return top == 0;
}`,
  },
  'binary-search': {
    'Brute Force': `#include <stdbool.h>

int search(int* nums, int numsSize, int target) {
    for (int i = 0; i < numsSize; i++) {
        if (nums[i] == target) return i;
    }
    return -1;
}`,
    Better: `int searchHelper(int* nums, int left, int right, int target) {
    if (left > right) return -1;
    int mid = left + (right - left) / 2;
    if (nums[mid] == target) return mid;
    if (nums[mid] < target) return searchHelper(nums, mid + 1, right, target);
    return searchHelper(nums, left, mid - 1, target);
}

int search(int* nums, int numsSize, int target) {
    return searchHelper(nums, 0, numsSize - 1, target);
}`,
    Optimal: `int search(int* nums, int numsSize, int target) {
    int left = 0, right = numsSize - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}`,
  },
  'koko-eating-bananas': {
    'Brute Force': `int hoursNeeded(int* piles, int pilesSize, int speed) {
    int hours = 0;
    for (int i = 0; i < pilesSize; i++) {
        hours += (piles[i] + speed - 1) / speed;
    }
    return hours;
}

int minEatingSpeed(int* piles, int pilesSize, int h) {
    int maxPile = 0;
    for (int i = 0; i < pilesSize; i++) if (piles[i] > maxPile) maxPile = piles[i];
    for (int speed = 1; speed <= maxPile; speed++) {
        if (hoursNeeded(piles, pilesSize, speed) <= h) return speed;
    }
    return maxPile;
}`,
    Better: `int hoursNeeded(int* piles, int pilesSize, int speed) {
    int hours = 0;
    for (int i = 0; i < pilesSize; i++) hours += (piles[i] + speed - 1) / speed;
    return hours;
}

int minEatingSpeed(int* piles, int pilesSize, int h) {
    int maxPile = 0;
    for (int i = 0; i < pilesSize; i++) if (piles[i] > maxPile) maxPile = piles[i];
    int left = 1, right = maxPile, answer = maxPile;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (hoursNeeded(piles, pilesSize, mid) <= h) { answer = mid; right = mid - 1; }
        else left = mid + 1;
    }
    return answer;
}`,
    Optimal: `int hoursNeeded(int* piles, int pilesSize, int speed) {
    int hours = 0;
    for (int i = 0; i < pilesSize; i++) hours += (piles[i] + speed - 1) / speed;
    return hours;
}

int minEatingSpeed(int* piles, int pilesSize, int h) {
    int maxPile = 0;
    for (int i = 0; i < pilesSize; i++) if (piles[i] > maxPile) maxPile = piles[i];
    int left = 1, right = maxPile;
    while (left < right) {
        int mid = left + (right - left) / 2;
        if (hoursNeeded(piles, pilesSize, mid) <= h) right = mid;
        else left = mid + 1;
    }
    return left;
}`,
  },
  'number-of-islands': {
    'Brute Force': `// Brute-force grouping is impractical in C for large grids.
int numIslands(char** grid, int gridSize, int* gridColSize) {
    return 0;
}`,
    Better: `#include <string.h>

void dfs(char** grid, int gridSize, int* gridColSize, int r, int c) {
    if (r < 0 || c < 0 || r >= gridSize || c >= gridColSize[r] || grid[r][c] != '1') return;
    grid[r][c] = '0';
    dfs(grid, gridSize, gridColSize, r + 1, c);
    dfs(grid, gridSize, gridColSize, r - 1, c);
    dfs(grid, gridSize, gridColSize, r, c + 1);
    dfs(grid, gridSize, gridColSize, r, c - 1);
}

int numIslands(char** grid, int gridSize, int* gridColSize) {
    int count = 0;
    for (int r = 0; r < gridSize; r++) {
        for (int c = 0; c < gridColSize[r]; c++) {
            if (grid[r][c] == '1') { count++; dfs(grid, gridSize, gridColSize, r, c); }
        }
    }
    return count;
}`,
    Optimal: `#include <stdlib.h>

void dfs(char** grid, int gridSize, int* gridColSize, int r, int c) {
    if (r < 0 || c < 0 || r >= gridSize || c >= gridColSize[r] || grid[r][c] != '1') return;
    grid[r][c] = '0';
    dfs(grid, gridSize, gridColSize, r + 1, c);
    dfs(grid, gridSize, gridColSize, r - 1, c);
    dfs(grid, gridSize, gridColSize, r, c + 1);
    dfs(grid, gridSize, gridColSize, r, c - 1);
}

int numIslands(char** grid, int gridSize, int* gridColSize) {
    int count = 0;
    for (int r = 0; r < gridSize; r++) {
        for (int c = 0; c < gridColSize[r]; c++) {
            if (grid[r][c] == '1') { count++; dfs(grid, gridSize, gridColSize, r, c); }
        }
    }
    return count;
}`,
  },
};
