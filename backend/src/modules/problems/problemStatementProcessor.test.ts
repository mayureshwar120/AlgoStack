import test from 'node:test';
import assert from 'node:assert';
import { cleanHtml, parseLeetCodeContent } from './problemStatementProcessor.js';

test('problemStatementProcessor Unit Tests', async (t) => {
  await t.test('cleanHtml handles code, superscript, tags, and entities correctly', () => {
    const raw = '<p>Given an array of <code>nums</code> where 1 &lt;= <code>nums.length</code> &le; 10<sup>4</sup> &amp; target &gt;= 0.</p>';
    const cleaned = cleanHtml(raw);
    assert.strictEqual(cleaned, 'Given an array of nums where 1 <= nums.length <= 10^4 & target >= 0.');
  });

  await t.test('parseLeetCodeContent parses pre-formatted example (Two Sum pattern)', () => {
    const html = `
<p>Given an array of integers <code>nums</code> and an integer <code>target</code>, return indices of the two numbers such that they add up to <code>target</code>.</p>
<p>You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the same element twice.</p>
<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> nums = [2,7,11,15], target = 9
<strong>Output:</strong> [0,1]
<strong>Explanation:</strong> Because nums[0] + nums[1] == 9, we return [0, 1].
</pre>
<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> nums = [3,2,4], target = 6
<strong>Output:</strong> [1,2]
</pre>
<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= nums.length &lt;= 10<sup>4</sup></code></li>
  <li><code>-10<sup>9</sup> &lt;= nums[i] &lt;= 10<sup>9</sup></code></li>
  <li><strong>Only one valid answer exists.</strong></li>
</ul>
<p><strong>Follow-up:</strong> Can you do it in O(n) time?</p>
`;

    const parsed = parseLeetCodeContent(html, 'Two Sum', 'Easy', 'two-sum');

    assert.strictEqual(parsed.title, 'Two Sum');
    assert.strictEqual(parsed.difficulty, 'Easy');
    assert.ok(parsed.description.includes('Given an array of integers nums and an integer target'));
    assert.ok(parsed.description.includes('You may assume that each input would have exactly one solution'));
    assert.strictEqual(parsed.example.input, 'nums = [2,7,11,15], target = 9');
    assert.strictEqual(parsed.example.output, '[0,1]');
    assert.strictEqual(parsed.example.explanation, 'Because nums[0] + nums[1] == 9, we return [0, 1].');
    assert.strictEqual(parsed.constraints.length, 3);
    assert.strictEqual(parsed.constraints[0], '2 <= nums.length <= 10^4');
    assert.strictEqual(parsed.constraints[1], '-10^9 <= nums[i] <= 10^9');
    assert.strictEqual(parsed.constraints[2], 'Only one valid answer exists.');
    assert.strictEqual(parsed.sourceUrl, 'https://leetcode.com/problems/two-sum/');
  });

  await t.test('parseLeetCodeContent parses example-block div structure (Valid Parentheses pattern)', () => {
    const html = `
<p>Given a string <code>s</code> containing just the characters <code>'('</code>, <code>')'</code>, <code>'{'</code>, <code>'}'</code>, <code>'['</code> and <code>']'</code>, determine if the input string is valid.</p>
<p>An input string is valid if:</p>
<ol>
  <li>Open brackets must be closed by the same type of brackets.</li>
  <li>Open brackets must be closed in the correct order.</li>
</ol>
<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<div class="example-block">
<p><strong>Input:</strong> <span class="example-io">s = "()"</span></p>
<p><strong>Output:</strong> <span class="example-io">true</span></p>
</div>
<p><strong class="example">Example 2:</strong></p>
<div class="example-block">
<p><strong>Input:</strong> <span class="example-io">s = "()[]{}"</span></p>
<p><strong>Output:</strong> <span class="example-io">true</span></p>
</div>
<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 10<sup>4</sup></code></li>
  <li><code>s</code> consists of parentheses only '()[]{}'.</li>
</ul>
`;

    const parsed = parseLeetCodeContent(html, 'Valid Parentheses', 'Easy', 'valid-parentheses');

    assert.strictEqual(parsed.title, 'Valid Parentheses');
    assert.strictEqual(parsed.difficulty, 'Easy');
    assert.ok(parsed.description.includes('determine if the input string is valid'));
    assert.strictEqual(parsed.example.input, 's = "()"');
    assert.strictEqual(parsed.example.output, 'true');
    assert.strictEqual(parsed.example.explanation, '');
    assert.strictEqual(parsed.constraints.length, 2);
    assert.strictEqual(parsed.constraints[0], '1 <= s.length <= 10^4');
  });

  await t.test('parseLeetCodeContent handles empty content gracefully', () => {
    const parsed = parseLeetCodeContent('', 'Custom Problem', 'Medium', 'custom-problem');
    assert.strictEqual(parsed.title, 'Custom Problem');
    assert.strictEqual(parsed.difficulty, 'Medium');
    assert.strictEqual(parsed.description, '');
    assert.deepStrictEqual(parsed.constraints, []);
    assert.deepStrictEqual(parsed.example, { input: '', output: '', explanation: '' });
  });
});

