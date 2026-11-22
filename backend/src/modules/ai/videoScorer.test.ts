import test from 'node:test';
import assert from 'node:assert';
import { rankTutorialVideos, ScoringContext, CandidateVideo } from './videoScorer.js';

test('Video Scorer Unit Tests', async (t) => {
  await t.test('1. Exact problem + concept match beats generic popular video', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'C++',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Complete Array Data Structure Guide',
        channelName: 'Popular Tech Channel',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        views: 10000000, // 10M views
        daysAgo: 100
      },
      {
        id: '2',
        title: 'Two Sum LeetCode HashMap Solution C++',
        channelName: 'NeetCode',
        thumbnailUrl: 'thumb2',
        url: 'url2',
        views: 50000, // 50K views
        daysAgo: 200
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, '2'); // Video 2 should win on relevance
  });

  await t.test('2. Highly relevant video beats a generic video with more views', () => {
    const context: ScoringContext = {
      title: 'Valid Parentheses',
      difficulty: 'Easy',
      tags: ['Stack'],
      concept: 'Stack'
    };

    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Valid Parentheses LeetCode Stack Tutorial',
        channelName: 'Coding Tutor',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        views: 1000,
        daysAgo: 10
      },
      {
        id: '2',
        title: 'JavaScript Coding Interview Questions',
        channelName: 'Big Channel',
        thumbnailUrl: 'thumb2',
        url: 'url2',
        views: 1000000,
        daysAgo: 20
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked[0].id, '1');
  });

  await t.test('3. Two Sum + HashMap video ranks above generic Array tutorial', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Array Tutorial for Beginners',
        channelName: 'Academy',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        views: 50000,
        daysAgo: 30
      },
      {
        id: '2',
        title: 'Two Sum HashMap Approach',
        channelName: 'Academy',
        thumbnailUrl: 'thumb2',
        url: 'url2',
        views: 50000,
        daysAgo: 30
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked[0].id, '2');
  });

  await t.test('4. Binary Search tutorial ranks above unrelated tutorial', () => {
    const context: ScoringContext = {
      title: 'Binary Search',
      difficulty: 'Easy',
      tags: ['Binary Search'],
      concept: 'Binary Search'
    };

    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Quick Sort Algorithm Explained',
        channelName: 'Sorting Channel',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        views: 50000,
        daysAgo: 50
      },
      {
        id: '2',
        title: 'Binary Search Tutorial LeetCode',
        channelName: 'Search Channel',
        thumbnailUrl: 'thumb2',
        url: 'url2',
        views: 50000,
        daysAgo: 50
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked[0].id, '2');
  });

  await t.test('5. Popularity affects ranking but does not dominate relevance', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      concept: 'Hash Map'
    };

    // Both videos are fully relevant, but one has more views
    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Two Sum Leetcode HashMap Tutorial',
        channelName: 'Channel A',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        views: 1000,
        daysAgo: 100
      },
      {
        id: '2',
        title: 'Two Sum Leetcode HashMap Tutorial',
        channelName: 'Channel A',
        thumbnailUrl: 'thumb2',
        url: 'url2',
        views: 500000,
        daysAgo: 100
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked[0].id, '2'); // Video 2 has more views, everything else is equal, so it should rank higher
  });

  await t.test('6. Missing view count does not break scoring', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Two Sum Leetcode HashMap Tutorial',
        channelName: 'Channel A',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        // views missing
        daysAgo: 100
      },
      {
        id: '2',
        title: 'Two Sum Leetcode HashMap Tutorial',
        channelName: 'Channel B',
        thumbnailUrl: 'thumb2',
        url: 'url2',
        views: 1000,
        daysAgo: 100
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 2);
    // Neutral scoring for views shouldn't crash the calculation
    assert.ok(ranked[0].finalScore > 0);
  });

  await t.test('7. Missing publication date does not break scoring', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Two Sum Leetcode HashMap Tutorial',
        channelName: 'Channel A',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        views: 1000
        // daysAgo missing
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.ok(ranked[0].finalScore > 0);
  });

  await t.test('8. Only one candidate returns correctly', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Two Sum Leetcode HashMap Tutorial',
        channelName: 'Channel A',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        views: 1000,
        daysAgo: 100
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, '1');
  });

  await t.test('9. Empty candidate list is handled correctly', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      concept: 'Hash Map'
    };

    const ranked = rankTutorialVideos([], context);
    assert.deepStrictEqual(ranked, []);
  });

  await t.test('10. Candidates are sorted from highest score to lowest score', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: '1',
        title: 'Generic Arrays Guide',
        channelName: 'Academy',
        thumbnailUrl: 'thumb1',
        url: 'url1',
        views: 500,
        daysAgo: 100
      },
      {
        id: '2',
        title: 'Two Sum HashMap Tutorial',
        channelName: 'Academy',
        thumbnailUrl: 'thumb2',
        url: 'url2',
        views: 500,
        daysAgo: 100
      },
      {
        id: '3',
        title: 'Two Sum Stack Hack',
        channelName: 'Academy',
        thumbnailUrl: 'thumb3',
        url: 'url3',
        views: 500,
        daysAgo: 100
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 2);
    assert.ok(ranked[0].finalScore >= ranked[1].finalScore);
    assert.strictEqual(ranked[0].id, '2'); // Best
  });

  await t.test('11. Language matching: C++ requested + C++ video -> preferred', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'C++',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'java-vid',
        title: 'Two Sum Java Solution',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000,
        daysAgo: 10
      },
      {
        id: 'cpp-vid',
        title: 'Two Sum C++ Solution',
        channelName: 'Academy',
        thumbnailUrl: 't2',
        url: 'u2',
        views: 1000,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, 'cpp-vid');
  });

  await t.test('12. Language matching: C++ requested + Java/Python rejected from pool', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'C++',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'java-vid',
        title: 'Two Sum Java Solution',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000,
        daysAgo: 10
      },
      {
        id: 'py-vid',
        title: 'Two Sum Python Solution',
        channelName: 'Academy',
        thumbnailUrl: 't2',
        url: 'u2',
        views: 1000,
        daysAgo: 10
      },
      {
        id: 'neutral-vid',
        title: 'Two Sum Leetcode Explained',
        channelName: 'Academy',
        thumbnailUrl: 't3',
        url: 'u3',
        views: 1000,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, 'neutral-vid');
  });

  await t.test('13. Language matching: C++ requested + language-neutral video allowed', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'C++',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'neutral-vid',
        title: 'Two Sum Explained',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, 'neutral-vid');
  });

  await t.test('14. Language matching: C++ requested + Java has more views but C++ still wins', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'C++',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'java-vid',
        title: 'Two Sum Java Solution',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000000,
        daysAgo: 10
      },
      {
        id: 'cpp-vid',
        title: 'Two Sum C++ Solution',
        channelName: 'Academy',
        thumbnailUrl: 't2',
        url: 'u2',
        views: 500,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, 'cpp-vid');
  });

  await t.test('15. Language matching: Java requested + Java video -> preferred', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'Java',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'cpp-vid',
        title: 'Two Sum C++ Solution',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000,
        daysAgo: 10
      },
      {
        id: 'java-vid',
        title: 'Two Sum Java Solution',
        channelName: 'Academy',
        thumbnailUrl: 't2',
        url: 'u2',
        views: 1000,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, 'java-vid');
  });

  await t.test('16. Language matching: Python requested + Python video -> preferred', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'Python',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'cpp-vid',
        title: 'Two Sum C++ Solution',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000,
        daysAgo: 10
      },
      {
        id: 'py-vid',
        title: 'Two Sum Python Solution',
        channelName: 'Academy',
        thumbnailUrl: 't2',
        url: 'u2',
        views: 1000,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, 'py-vid');
  });

  await t.test('17. Language matching: No language specified -> existing behavior remains', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'cpp-vid',
        title: 'Two Sum C++ Solution',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000,
        daysAgo: 10
      },
      {
        id: 'py-vid',
        title: 'Two Sum Python Solution',
        channelName: 'Academy',
        thumbnailUrl: 't2',
        url: 'u2',
        views: 1000,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 2);
  });

  await t.test('18. Language matching: No compatible-language candidate -> language-neutral candidate can win', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'C++',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'py-vid',
        title: 'Two Sum Python Solution',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000,
        daysAgo: 10
      },
      {
        id: 'neutral-vid',
        title: 'Two Sum Leetcode Explanation',
        channelName: 'Academy',
        thumbnailUrl: 't2',
        url: 'u2',
        views: 1000,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 1);
    assert.strictEqual(ranked[0].id, 'neutral-vid');
  });

  await t.test('19. Language matching: All candidates conflicting -> fallback works correctly', () => {
    const context: ScoringContext = {
      title: 'Two Sum',
      difficulty: 'Easy',
      tags: ['Array', 'Hash Table'],
      language: 'C++',
      concept: 'Hash Map'
    };

    const videos: CandidateVideo[] = [
      {
        id: 'py-vid',
        title: 'Two Sum Python Solution',
        channelName: 'Academy',
        thumbnailUrl: 't1',
        url: 'u1',
        views: 1000,
        daysAgo: 10
      },
      {
        id: 'java-vid',
        title: 'Two Sum Java Solution',
        channelName: 'Academy',
        thumbnailUrl: 't2',
        url: 'u2',
        views: 10000,
        daysAgo: 10
      }
    ];

    const ranked = rankTutorialVideos(videos, context);
    assert.strictEqual(ranked.length, 2);
    assert.strictEqual(ranked[0].id, 'java-vid');
  });
});

