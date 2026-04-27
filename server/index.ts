import fs from 'fs/promises';
import path from 'path';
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

/** Seed the in-memory db from data/processed/ on startup. */
async function seed(): Promise<void> {
  if ((await db.file.count()) > 0) return;
  const dir = path.resolve('data/processed');
  const names = await fs.readdir(dir);
  for (const name of names.filter((n) => n.endsWith('.json'))) {
    const raw = await fs.readFile(path.join(dir, name), 'utf-8');
    const doc = JSON.parse(raw) as { title: string; body: string };
    await db.file.insert({
      title: doc.title,
      text: doc.body,
      tags: ['bahai-text'],
      createdAt: Date.now(),
    });
  }
}

seed();
