import type { File } from '../shared/collections.js';
import { db } from './db.js';

/**
 * Request handlers. `getBooks` returns every file row whose `tags`
 * array contains 'bahai-text'. In the current fixture state the DB
 * is empty, so this always returns []. Until data is seeded with
 * the expected tag, the /research page will show the empty state.
 */
export const requests = {
  async getBooks(_userId: string, _input: Record<string, never>): Promise<File[]> {
    return db.file.find({ tags: { $in: ['bahai-text'] } });
  },
};
