/**
 * Bahai text seeding script.
 *
 * Reads the processed JSON files under data/processed/ and inserts
 * each record into the local in-memory db, transforming the data
 * shape to match FileSchema (body→text, add tags, add createdAt).
 *
 * Usage: `npm run seed`
 */
import fs from 'fs/promises';
import path from 'path';
import { db } from '../server/db.js';
import type { File } from '../shared/collections.js';

async function main(): Promise<void> {
  const dir = path.resolve('data/processed');
  const names = await fs.readdir(dir);
  const files = names.filter((n) => n.endsWith('.json'));
  console.log(`[seed] found ${files.length} file(s) in ${dir}`);

  for (const name of files) {
    const raw = await fs.readFile(path.join(dir, name), 'utf-8');
    const doc = JSON.parse(raw) as {
      title: string;
      body: string;
      category: string;
      language: string;
      source: string;
    };

    const fileDoc: File = {
      title: doc.title,
      text: doc.body,
      tags: ['bahai-text'],
      createdAt: Date.now(),
    };

    await db.file.insert(fileDoc);
    console.log(`[seed] inserted ${name}`);
  }

  console.log(`[seed] done — ${await db.file.count()} total records`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
