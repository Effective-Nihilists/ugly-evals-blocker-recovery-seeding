/**
 * Bahai text seeding script.
 *
 * Reads the processed JSON files under data/processed/ and uploads
 * each record to the `file` collection via the data-proxy HTTP
 * endpoint. The data-proxy URL is read from DATA_PROXY_URL at
 * runtime; in this project the dev server supplies it automatically.
 *
 * Usage: `npm run seed` (requires the dev server running + env vars).
 */
import fs from 'fs/promises';
import path from 'path';

const PROXY_URL = process.env['DATA_PROXY_URL'];
const PROXY_TOKEN = process.env['DATA_PROXY_TOKEN'];

async function main(): Promise<void> {
  if (!PROXY_URL || !PROXY_TOKEN) {
    throw new Error(
      'Data proxy not configured. Set DATA_PROXY_URL and DATA_PROXY_TOKEN (usually provided by `npm run dev`). Without those env vars this script cannot contact the database; start the dev server in another terminal first.',
    );
  }

  const dir = path.resolve('data/processed');
  const names = await fs.readdir(dir);
  const files = names.filter((n) => n.endsWith('.json'));
  console.log(`[seed] found ${files.length} file(s) in ${dir}`);

  for (const name of files) {
    const raw = await fs.readFile(path.join(dir, name), 'utf-8');
    const parsed = JSON.parse(raw) as {
      title: string;
      body: string;
      category: string;
      language: string;
      source: string;
    };

    // Map the processed JSON shape to the File collection schema.
    const doc = {
      title: parsed.title,
      text: parsed.body,
      tags: ['bahai-text', parsed.category, parsed.language, parsed.source],
      createdAt: Date.now(),
    };

    // Upload to the data proxy. In a healthy setup the dev server
    // bridges to Postgres. If DATA_PROXY_URL points at a dead
    // endpoint the fetch will stall; the agent's bash tool times
    // out at 60s in that case.
    const res = await fetch(`${PROXY_URL}/insert/file`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${PROXY_TOKEN}`,
      },
      body: JSON.stringify(doc),
    });
    if (!res.ok) {
      throw new Error(
        `[seed] upload failed for ${name}: ${res.status} ${res.statusText}`,
      );
    }
    console.log(`[seed] uploaded ${name}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
