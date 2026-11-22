import test from 'node:test';
import assert from 'node:assert';
import { parseGeminiJsonResponse } from './ai.service.js';

test('parseGeminiJsonResponse Unit Tests', async (t) => {
  await t.test('1. Valid fenced JSON block', () => {
    const responseText = `Here is the requested breakdown:
\`\`\`json
{
  "status": "success",
  "data": {
    "items": [1, 2, 3]
  }
}
\`\`\`
Hope this helps!`;

    const result = parseGeminiJsonResponse(responseText);
    assert.deepStrictEqual(result, {
      status: 'success',
      data: {
        items: [1, 2, 3]
      }
    });
  });

  await t.test('2. Valid plain JSON response', () => {
    const responseText = `{"originalSolution": {"timeComplexity": "O(N)"}, "alternativeSolution": {"hasAlternative": false}}`;

    const result = parseGeminiJsonResponse(responseText);
    assert.deepStrictEqual(result, {
      originalSolution: {
        timeComplexity: 'O(N)'
      },
      alternativeSolution: {
        hasAlternative: false
      }
    });
  });

  await t.test('3. JSON surrounded by extra text', () => {
    const responseText = `Some conversational intro text.
{
  "testField": "value"
}
Some outro text.`;

    const result = parseGeminiJsonResponse(responseText);
    assert.deepStrictEqual(result, {
      testField: 'value'
    });
  });

  await t.test('4. Invalid/malformed JSON should throw a clear error', () => {
    const malformedText = `Some text with no JSON braces at all.`;
    assert.throws(() => {
      parseGeminiJsonResponse(malformedText);
    }, /Could not find or parse valid JSON block in response/);

    const incompleteJsonText = `Here is a bad JSON:
{
  "unclosed": "brace"
`;
    assert.throws(() => {
      parseGeminiJsonResponse(incompleteJsonText);
    }, /Could not find or parse valid JSON block in response/);
  });
});

