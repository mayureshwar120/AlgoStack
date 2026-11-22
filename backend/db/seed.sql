INSERT INTO problems (slug, title, difficulty, description, tags, constraints, source_url, acceptance_rate)
VALUES
  ('two-sum', 'Two Sum', 'Easy', 'Return indices of two numbers that add up to target.', ARRAY['Array', 'Hash Table'], ARRAY['Exactly one answer exists.', 'Do not reuse the same element.'], 'https://leetcode.com/problems/two-sum/', 55.20),
  ('valid-parentheses', 'Valid Parentheses', 'Easy', 'Validate bracket pairs using order and nesting.', ARRAY['String', 'Stack'], ARRAY['Input contains only bracket characters.'], 'https://leetcode.com/problems/valid-parentheses/', 41.80),
  ('binary-search', 'Binary Search', 'Easy', 'Find target in a sorted array in logarithmic time.', ARRAY['Array', 'Binary Search'], ARRAY['Array is sorted ascending.'], 'https://leetcode.com/problems/binary-search/', 58.90),
  ('koko-eating-bananas', 'Koko Eating Bananas', 'Medium', 'Find the minimum eating speed that finishes all piles within h hours.', ARRAY['Array', 'Binary Search'], ARRAY['Search over possible speeds.', 'Use ceiling division.'], 'https://leetcode.com/problems/koko-eating-bananas/', 48.70),
  ('number-of-islands', 'Number of Islands', 'Medium', 'Count connected groups of land in a grid.', ARRAY['Depth-First Search', 'Breadth-First Search', 'Matrix'], ARRAY['Land connects horizontally or vertically.'], 'https://leetcode.com/problems/number-of-islands/', 61.40)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO problem_intelligence_cache (problem_id, cache_key, model, generated_by, generated_content, source_hash)
SELECT
  id,
  slug || ':v1',
  'seeded-phase-1',
  'seed',
  jsonb_build_object(
    'coreIdea', jsonb_build_object(
      'mainPattern', tags[1],
      'intuition', 'Use the primary pattern to reduce the search space and make the key invariant explicit.',
      'keyInsight', 'Identify the condition that lets you avoid repeating unnecessary work.'
    ),
    'solutionHub', jsonb_build_array(
      jsonb_build_object('label', 'Brute Force', 'approach', 'Try the direct exhaustive approach first.', 'steps', jsonb_build_array('Enumerate candidates.', 'Validate each candidate.', 'Return the first valid answer.'), 'timeComplexity', 'Varies', 'spaceComplexity', 'Varies'),
      jsonb_build_object('label', 'Better', 'approach', 'Introduce the main data structure or ordering property.', 'steps', jsonb_build_array('Track useful state.', 'Avoid repeated checks.', 'Keep correctness easy to explain.'), 'timeComplexity', 'Improved', 'spaceComplexity', 'Usually extra state'),
      jsonb_build_object('label', 'Optimal', 'approach', 'Use the canonical pattern for this problem.', 'steps', jsonb_build_array('Define invariant.', 'Process each input unit once when possible.', 'Return after all constraints are satisfied.'), 'timeComplexity', 'Optimal for pattern', 'spaceComplexity', 'Pattern dependent')
    ),
    'commonMistakes', jsonb_build_array('Missing edge cases.', 'Using the right pattern with unclear invariants.', 'Returning before validating all constraints.'),
    'interviewTips', jsonb_build_array('State the brute force first.', 'Name the pattern.', 'Explain why the optimal solution is correct.')
  ),
  slug || ':' || updated_at::TEXT
FROM problems
ON CONFLICT (problem_id, cache_key) DO NOTHING;
