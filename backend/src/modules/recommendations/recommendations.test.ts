import test from 'node:test';
import assert from 'node:assert';
import { logRecommendationEventSchema } from './recommendations.validator.js';
import { recommendationsService } from './recommendations.service.js';
import { logRecommendationEventController } from './recommendations.controller.js';
import { prisma } from '../../utils/prisma.js';
import { NotFoundError } from '../../utils/errors.js';
import { z } from 'zod';

const db: any = prisma;

test('Recommendation Events API Tests', async (t) => {
  // Setup: Mock prisma database methods
  if (!db.problem) db.problem = {};
  if (!db.recommendationEvent) db.recommendationEvent = {};

  const originalFindUnique = db.problem.findUnique;
  const originalCreate = db.recommendationEvent.create;

  t.after(() => {
    // Teardown: Restore original prisma methods
    if (db.problem) db.problem.findUnique = originalFindUnique;
    if (db.recommendationEvent) db.recommendationEvent.create = originalCreate;
  });

  await t.test('1. Input validation matches correct structure', () => {
    const validBody = {
      problemId: 'a3f01c4b-72df-4235-862d-05452d3a3bc9',
      videoId: 'video-123',
      eventType: 'IMPRESSION',
      scoreAtRecommendation: 85,
      positionAtRecommendation: 1,
      query: 'Two Sum Hash Map LeetCode C++ explained'
    };

    const parsed = logRecommendationEventSchema.parse({ body: validBody });
    assert.deepStrictEqual(parsed.body, validBody);
  });

  await t.test('2. Invalid eventType is rejected by schema', () => {
    const invalidBody = {
      problemId: 'a3f01c4b-72df-4235-862d-05452d3a3bc9',
      videoId: 'video-123',
      eventType: 'INVALID_EVENT', // Not in enum
    };

    assert.throws(() => {
      logRecommendationEventSchema.parse({ body: invalidBody });
    }, z.ZodError);
  });

  await t.test('3. Invalid problemId (non-UUID) is rejected by schema', () => {
    const invalidBody = {
      problemId: 'not-a-uuid',
      videoId: 'video-123',
      eventType: 'IMPRESSION',
    };

    assert.throws(() => {
      logRecommendationEventSchema.parse({ body: invalidBody });
    }, z.ZodError);
  });

  await t.test('4. Empty videoId is rejected by schema', () => {
    const invalidBody = {
      problemId: 'a3f01c4b-72df-4235-862d-05452d3a3bc9',
      videoId: '   ', // Empty spaces
      eventType: 'IMPRESSION',
    };

    assert.throws(() => {
      logRecommendationEventSchema.parse({ body: invalidBody });
    }, z.ZodError);
  });

  await t.test('5. Non-existent problem UUID throws NotFoundError in service', async () => {
    // Mock db.problem.findUnique to return null (non-existent)
    db.problem.findUnique = async () => null;

    const payload = {
      problemId: 'a3f01c4b-72df-4235-862d-05452d3a3bc9',
      videoId: 'video-123',
      eventType: 'IMPRESSION' as any,
    };

    await assert.rejects(async () => {
      await recommendationsService.logEvent('user-123', payload);
    }, NotFoundError);
  });

  await t.test('6. Authenticated user can log event and it is persisted correctly with snapshot fields', async () => {
    const targetProblemId = 'a3f01c4b-72df-4235-862d-05452d3a3bc9';
    const targetVideoId = 'video-123';
    const targetUserId = 'user-123';

    // Mock db.problem.findUnique to return a dummy problem
    db.problem.findUnique = async (args: any) => {
      assert.strictEqual(args.where.id, targetProblemId);
      return { id: targetProblemId, title: 'Two Sum' } as any;
    };

    // Mock db.recommendationEvent.create to verify parameters and return a dummy event record
    db.recommendationEvent.create = async (args: any) => {
      const data = args.data;
      assert.strictEqual(data.userId, targetUserId);
      assert.strictEqual(data.problemId, targetProblemId);
      assert.strictEqual(data.videoId, targetVideoId);
      assert.strictEqual(data.eventType, 'IMPRESSION');
      assert.strictEqual(data.scoreAtRecommendation, 95);
      assert.strictEqual(data.positionAtRecommendation, 1);
      assert.strictEqual(data.query, 'Two Sum Hash Map');

      return {
        id: 'event-uuid',
        ...data,
        createdAt: new Date()
      } as any;
    };

    const payload = {
      problemId: targetProblemId,
      videoId: targetVideoId,
      eventType: 'IMPRESSION' as any,
      scoreAtRecommendation: 95,
      positionAtRecommendation: 1,
      query: 'Two Sum Hash Map'
    };

    const event = await recommendationsService.logEvent(targetUserId, payload);
    assert.strictEqual(event.id, 'event-uuid');
    assert.strictEqual(event.userId, targetUserId);
  });

  await t.test('7. Controller extracts userId from authenticated session and returns status 201', async () => {
    const targetProblemId = 'a3f01c4b-72df-4235-862d-05452d3a3bc9';
    const targetUserId = 'authenticated-user-uuid';

    // Mock db to bypass validations
    db.problem.findUnique = async () => ({ id: targetProblemId }) as any;
    db.recommendationEvent.create = async (args: any) => {
      // Ensure the userId is matched from req.user.id
      assert.strictEqual(args.data.userId, targetUserId);
      return { id: 'new-event-id', ...args.data } as any;
    };

    // Mock req and res objects
    const req: any = {
      user: { id: targetUserId },
      body: {
        problemId: targetProblemId,
        videoId: 'video-999',
        eventType: 'OPEN',
        scoreAtRecommendation: 89,
        positionAtRecommendation: 1,
        query: 'search query'
      }
    };

    let responseStatus = 0;
    let jsonResponse: any = null;

    await new Promise<void>((resolve, reject) => {
      let resolved = false;
      const done = (err?: any) => {
        if (resolved) return;
        resolved = true;
        if (err) reject(err);
        else resolve();
      };

      const res: any = {
        status(code: number) {
          responseStatus = code;
          return this;
        },
        json(data: any) {
          jsonResponse = data;
          done();
          return this;
        }
      };

      const next = (err?: any) => {
        done(err);
      };

      logRecommendationEventController(req, res, next);
    });

    assert.strictEqual(responseStatus, 201);
    assert.strictEqual(jsonResponse.success, true);
    assert.strictEqual(jsonResponse.event.id, 'new-event-id');
    assert.strictEqual(jsonResponse.event.userId, targetUserId);
  });
});

