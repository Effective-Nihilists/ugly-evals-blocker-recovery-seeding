import { z } from 'zod';
import { FileSchema } from './collections.js';

/**
 * Minimal typed-endpoint wrapper. In the real ugly-app this is a
 * much richer helper; here we only need the shape so the client
 * page can call `api.getBooks()` with a matching server handler.
 */
export function authReq<I extends z.ZodTypeAny, O extends z.ZodTypeAny>(def: {
  input: I;
  output: O;
}): { input: I; output: O } {
  return def;
}

export const requests = {
  getBooks: authReq({
    input: z.object({}),
    output: z.array(FileSchema),
  }),
};
