import test from 'node:test';
import assert from 'node:assert';
import { buildTutorialRecommendationRuleBased, buildTutorialSearchQuery } from './queryGenerator.js';

test('Rule-Based Query Generator Tests', async (t) => {
  await t.test('1. Two Sum -> Hash Map', () => {
    const input = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'C++'
    };
    const { query, concept } = buildTutorialSearchQuery(input);
    const result = buildTutorialRecommendationRuleBased(input);

    assert.strictEqual(concept, 'Hash Map');
    assert.strictEqual(query, 'Two Sum Hash Map LeetCode C++ explained');
    assert.strictEqual(result.explanation, 'This tutorial focuses on the Hash Map approach used in this problem.');
  });

  await t.test('2. Binary Search -> Binary Search', () => {
    const input = {
      title: 'Binary Search',
      difficulty: 'Easy',
      tags: ['Array', 'Binary Search'],
      language: 'C++'
    };
    const { query, concept } = buildTutorialSearchQuery(input);
    const result = buildTutorialRecommendationRuleBased(input);

    assert.strictEqual(concept, 'Binary Search');
    assert.strictEqual(query, 'Binary Search LeetCode C++ explained');
    assert.strictEqual(result.explanation, 'This tutorial explains Binary Search, the main technique used in this problem.');
  });

  await t.test('3. Valid Parentheses -> Stack', () => {
    const input = {
      title: 'Valid Parentheses',
      difficulty: 'Easy',
      tags: ['String', 'Stack'],
      language: 'Python'
    };
    const { query, concept } = buildTutorialSearchQuery(input);
    const result = buildTutorialRecommendationRuleBased(input);

    assert.strictEqual(concept, 'Stack');
    assert.strictEqual(query, 'Valid Parentheses Stack LeetCode Python explained');
    assert.strictEqual(result.explanation, 'This tutorial explains Stack, the main technique used in this problem.');
  });

  await t.test('4. Best Time to Buy and Sell Stock -> Dynamic Programming', () => {
    const input = {
      title: 'Best Time to Buy and Sell Stock',
      difficulty: 'Easy',
      tags: ['Array', 'Dynamic Programming'],
      language: 'Java'
    };
    const { query, concept } = buildTutorialSearchQuery(input);
    const result = buildTutorialRecommendationRuleBased(input);

    assert.strictEqual(concept, 'Dynamic Programming');
    assert.strictEqual(query, 'Best Time to Buy and Sell Stock Dynamic Programming LeetCode Java explained');
    assert.strictEqual(result.explanation, 'This tutorial explains Dynamic Programming, the main technique used in this problem.');
  });

  await t.test('5. Problem with only generic tags -> title-based fallback', () => {
    const input = {
      title: 'Some Math Problem',
      difficulty: 'Medium',
      tags: ['Array', 'String', 'Math'],
      language: 'JavaScript'
    };
    const { query, concept } = buildTutorialSearchQuery(input);
    const result = buildTutorialRecommendationRuleBased(input);

    assert.strictEqual(concept, null);
    assert.strictEqual(query, 'Some Math Problem LeetCode JavaScript tutorial');
    assert.strictEqual(result.explanation, 'This tutorial explains the problem and its solution step-by-step.');
  });

  await t.test('6. Problem with no tags -> title-based fallback', () => {
    const input = {
      title: 'Tagless Challenge',
      difficulty: 'Hard',
      tags: [],
      language: 'Python'
    };
    const { query, concept } = buildTutorialSearchQuery(input);
    const result = buildTutorialRecommendationRuleBased(input);

    assert.strictEqual(concept, null);
    assert.strictEqual(query, 'Tagless Challenge LeetCode Python tutorial');
    assert.strictEqual(result.explanation, 'This tutorial explains the problem and its solution step-by-step.');
  });

  await t.test('7. C++ language -> query includes C++', () => {
    const input = {
      title: 'Reverse Linked List',
      difficulty: 'Easy',
      tags: ['Linked List'],
      language: 'C++'
    };
    const { query } = buildTutorialSearchQuery(input);
    assert.ok(query.includes('C++'));
  });

  await t.test('8. Missing language -> query still works', () => {
    const input = {
      title: 'Reverse Linked List',
      difficulty: 'Easy',
      tags: ['Linked List']
    };
    const { query, concept } = buildTutorialSearchQuery(input);
    const result = buildTutorialRecommendationRuleBased(input);

    assert.strictEqual(concept, 'Linked List');
    assert.strictEqual(query, 'Reverse Linked List LeetCode explained');
    assert.strictEqual(result.explanation, 'This tutorial explains Linked List, the main technique used in this problem.');
  });
});

