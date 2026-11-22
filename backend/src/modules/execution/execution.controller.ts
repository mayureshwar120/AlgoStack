import { Request, Response, NextFunction } from 'express';
import { asyncHandler } from '../../middleware/async.middleware.js';
import { executionService } from './execution.service.js';
import { sendSuccess } from '../../utils/response.js';

export const runExecutionController = asyncHandler(async (req: Request, res: Response, _next: NextFunction) => {
  const { language, code, input } = req.body;

  try {
    const result = await executionService.run({ language, code, input });
    return sendSuccess(res, result, 200, 'Code execution completed');
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'An unexpected execution engine error occurred.';
    
    // Return standard response structure even in case of external service/network failure
    return sendSuccess(
      res,
      {
        output: '',
        stderr: `Execution Provider Error: ${errorMessage}`,
        compileError: '',
        executionTime: 0,
      },
      200,
      'Code execution failed at provider level'
    );
  }
});

