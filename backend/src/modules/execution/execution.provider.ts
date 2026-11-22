import { ExecutionRequest, ExecutionResult } from './execution.types.js';

export interface ExecutionProvider {
  execute(request: ExecutionRequest): Promise<ExecutionResult>;
}

