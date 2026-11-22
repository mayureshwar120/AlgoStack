# AlgoStack LeetCode Companion Extension (Step 3: AlgoStack Import Integration)

A Manifest V3 Chrome/Edge extension that automatically activates on LeetCode problem pages (`https://leetcode.com/problems/*`), detects problem details, collects the user's submitted solution code, and imports both directly into the user's **AlgoStack Knowledge Vault**.

---

## The Complete Flow

```
1. Student opens LeetCode problem (e.g. https://leetcode.com/problems/two-sum/)
     ↓
2. Extension detects problem metadata:
   • Problem Title (e.g. "Two Sum")
   • Difficulty (e.g. "Easy")
   • Slug (e.g. "two-sum")
   • URL (e.g. "leetcode.com/problems/two-sum")
     ↓
3. Student solves & submits on LeetCode
     ↓
4. Student copies solution code, opens AlgoStack Extension popup
     ↓
5. Student pastes code into "YOUR SOLUTION" textarea
     ↓
6. Student selects programming language (C++, C, Python, Java, JavaScript, TypeScript)
     ↓
7. Student clicks [ Import to AlgoStack ]
     ↓
8. Extension validates authentication & inputs:
   • Reads active AlgoStack session from localStorage / bridge
   • If not logged in → prompts user to connect & opens login page
   • If empty code → prompts user to paste code
     ↓
9. Extension sends POST request to AlgoStack API (`/api/problems/import`):
   • Reuses existing backend import service & Prisma schema
   • Case-insensitive language & difficulty enum normalization
   • Duplicate detection: checks if solution already exists for user
     ↓
10. Success Screen displayed:
   • "✓ Imported to AlgoStack" (or "Already imported to AlgoStack")
   • Shows Problem Name & Selected Language
   • Solution: Saved
   • [ Open in AlgoStack ] button → navigates directly to `/vault/:slug`
```

---

## Prerequisites

Make sure the AlgoStack web application and backend API are running locally:

1. **Start Backend API** (Port `4000`):
   ```powershell
   cd d:\PROCODE\backend
   npm run dev
   ```

2. **Start Frontend Web App** (Port `5173`):
   ```powershell
   cd d:\PROCODE
   npm run dev
   ```

3. **Log In to AlgoStack**:
   - Open [http://localhost:5173/login](http://localhost:5173/login) in Google Chrome / Edge and log in to your account.
   - The extension will automatically synchronize your session token.

---

## How to Build the Extension

1. Open a terminal in `algostack-extension/`:
   ```powershell
   cd d:\PROCODE\algostack-extension
   npm run build
   ```

2. Output files will be bundled into `dist/`.

---

## How to Load / Reload in Chrome

1. Open Google Chrome.
2. In the address bar, navigate to:
   ```text
   chrome://extensions
   ```
3. Enable **"Developer mode"** (toggle in the top-right corner).
4. If loaded previously:
   - Click the **Reload** button (circular arrow) on the **"AlgoStack - LeetCode Companion"** card.
5. If loading for the first time:
   - Click **"Load unpacked"** (top-left).
   - Select the directory: `d:\PROCODE\algostack-extension\dist`.
6. Pin the extension to your Chrome toolbar.

---

## Step-by-Step Testing Guide

### 1. Verify Authentication Status
- Click the AlgoStack extension icon in Chrome.
- In the top-right header, verify the auth pill:
  - If logged in on `http://localhost:5173`: displays a green indicator dot and your user name/email (e.g. `Connected as User`).
  - If not logged in: displays an amber dot and `Connect`. Clicking it opens the login page.

### 2. Open a LeetCode Problem
- Open any LeetCode problem, e.g. [https://leetcode.com/problems/two-sum/](https://leetcode.com/problems/two-sum/)
- Click the extension icon.
- Verify that **Problem:** `Two Sum`, **Difficulty:** `Easy`, **Slug:** `two-sum` are automatically populated.

### 3. Import Solution Code
- Paste your solution into the code textarea:
  ```cpp
  class Solution {
  public:
      vector<int> twoSum(vector<int>& nums, int target) {
          unordered_map<int, int> seen;
          for (int i = 0; i < nums.size(); ++i) {
              int complement = target - nums[i];
              if (seen.count(complement)) return {seen[complement], i};
              seen[nums[i]] = i;
          }
          return {};
      }
  };
  ```
- Select `C++` in the language dropdown.
- Click **[ Import to AlgoStack ]**.

### 4. Verify Success & Open in AlgoStack
- The button briefly displays `Importing...` in a disabled state.
- The extension transitions to the **Success Screen**:
  - `✓ Imported to AlgoStack`
  - Problem: `Two Sum`
  - Language: `C++`
  - Solution: `Saved`
- Click the green **[ Open in AlgoStack ]** button:
  - Opens `http://localhost:5173/vault/two-sum` in a new tab.
  - Verify that the problem is present in your Knowledge Vault with your imported solution!

### 5. Verify Duplicate Handling
- Return to the extension popup on the same problem.
- Click **Edit or re-import code** and click **[ Import to AlgoStack ]** again.
- The extension gracefully responds with:
  - `Already imported to AlgoStack`
  - The **[ Open in AlgoStack ]** button is still active and navigates directly to your existing vault entry without creating duplicate records.
