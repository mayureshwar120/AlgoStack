import { problemsService } from '../src/modules/problems/problems.service.js';
import { prisma } from '../src/utils/prisma.js';

async function test() {
  console.log('🚀 Running Import Pipeline Test...\n');

  const jojoId = "b72baf44-ab78-4c25-b5b8-3d4147e3ae7f"; // jojo9@gmail.com
  const mayurId = "39b04bda-a366-41e3-9002-657ef54a3643"; // mayursakhi6@gmail.com

  console.log('--- TEST 1: Mayur importing Two Sum (slug: two-sum, problem in catalog with userId: null) ---');
  try {
    const res1 = await problemsService.importProblem(mayurId, {
      title: "Two Sum",
      slug: "two-sum",
      url: "https://leetcode.com/problems/two-sum/",
      difficulty: "Easy",
      language: "C++",
      code: "class Solution { public: vector<int> twoSum(vector<int>& nums, int target) { return {0, 1}; } };",
    });
    console.log('✅ TEST 1 Success:', res1);
  } catch (err: any) {
    console.error('❌ TEST 1 Failed:', err?.message || err);
  }

  console.log('\n--- TEST 2: Jojo importing Two Sum (same problem, different user) ---');
  try {
    const res2 = await problemsService.importProblem(jojoId, {
      title: "Two Sum",
      slug: "two-sum",
      url: "https://leetcode.com/problems/two-sum/",
      difficulty: "Easy",
      language: "C++",
      code: "class Solution { public: vector<int> twoSum(vector<int>& nums, int target) { return {0, 1}; } };",
    });
    console.log('✅ TEST 2 Success:', res2);
  } catch (err: any) {
    console.error('❌ TEST 2 Failed:', err?.message || err);
  }

  console.log('\n--- TEST 3: Jojo importing peak-index-in-a-mountain-array (exists with Mayur as userId) ---');
  try {
    const res3 = await problemsService.importProblem(jojoId, {
      title: "Peak Index in a Mountain Array",
      slug: "peak-index-in-a-mountain-array",
      url: "https://leetcode.com/problems/peak-index-in-a-mountain-array/",
      difficulty: "Medium",
      language: "C++",
      code: "class Solution { public: int peakIndexInMountainArray(vector<int>& arr) { return 1; } };",
    });
    console.log('✅ TEST 3 Success:', res3);
  } catch (err: any) {
    console.error('❌ TEST 3 Failed:', err?.message || err);
  }

  console.log('\n--- TEST 4: Jojo importing a brand new problem "reverse-string" ---');
  try {
    const res4 = await problemsService.importProblem(jojoId, {
      title: "Reverse String",
      slug: "reverse-string",
      url: "https://leetcode.com/problems/reverse-string/",
      difficulty: "Easy",
      language: "C++",
      code: "class Solution { public: void reverseString(vector<char>& s) { reverse(s.begin(), s.end()); } };",
    });
    console.log('✅ TEST 4 Success:', res4);
  } catch (err: any) {
    console.error('❌ TEST 4 Failed:', err?.message || err);
  }

  console.log('\n--- TEST 5: Verify listProblems for Mayur ---');
  const mayurList = await problemsService.listProblems(mayurId);
  console.log(`Mayur has ${mayurList.length} vault items. Sample:`, mayurList.map(p => ({ id: p.id, slug: p.slug, title: p.title })));

  console.log('\n--- TEST 6: Verify listProblems for Jojo ---');
  const jojoList = await problemsService.listProblems(jojoId);
  console.log(`Jojo has ${jojoList.length} vault items. Sample:`, jojoList.map(p => ({ id: p.id, slug: p.slug, title: p.title })));

  await prisma.$disconnect();
}

test().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
