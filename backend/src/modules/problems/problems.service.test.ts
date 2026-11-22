import test from 'node:test';
import assert from 'node:assert';
import { problemsService } from './problems.service.js';

test('problemsService.getProblemStatement Integration Tests', async (t) => {
  const testProblems = [
    {
      slug: 'two-sum',
      expectedTitle: 'Two Sum',
      expectedDifficulty: 'Easy',
    },
    {
      slug: 'valid-parentheses',
      expectedTitle: 'Valid Parentheses',
      expectedDifficulty: 'Easy',
    },
    {
      slug: 'koko-eating-bananas',
      expectedTitle: 'Koko Eating Bananas',
      expectedDifficulty: 'Medium',
    },
    {
      slug: 'number-of-islands',
      expectedTitle: 'Number of Islands',
      expectedDifficulty: 'Medium',
    },
    {
      slug: 'binary-search',
      expectedTitle: 'Binary Search',
      expectedDifficulty: 'Easy',
    },
  ];

  for (const { slug, expectedTitle, expectedDifficulty } of testProblems) {
    await t.test(`fetches and parses problem statement for: ${slug}`, async () => {
      const statement = await problemsService.getProblemStatement(slug);

      assert.ok(statement, 'Statement should be returned');
      assert.strictEqual(statement.title, expectedTitle);
      assert.strictEqual(statement.difficulty, expectedDifficulty);
      assert.ok(statement.description && statement.description.length > 10, 'Description should be populated');
      assert.ok(Array.isArray(statement.constraints), 'Constraints should be an array');
      assert.ok(statement.constraints.length > 0, 'Constraints should not be empty');
      assert.ok(statement.example, 'Example object should exist');
      assert.ok(statement.example.input, 'Example input should exist');
      assert.ok(statement.example.output, 'Example output should exist');
      assert.ok(statement.sourceUrl.includes(slug), 'Source URL should match slug');

      // Test caching: immediate second fetch
      const start = Date.now();
      const cachedStatement = await problemsService.getProblemStatement(slug);
      const duration = Date.now() - start;

      assert.deepStrictEqual(cachedStatement, statement);
      assert.ok(duration < 50, `Cached call should be immediate, took ${duration}ms`);
    });
  }

  await t.test('handles non-existent problem slug with clean error', async () => {
    await assert.rejects(
      async () => {
        await problemsService.getProblemStatement('this-problem-slug-definitely-does-not-exist-12345');
      },
      /Problem statement for '.*' could not be found or fetched/
    );
  });
});

