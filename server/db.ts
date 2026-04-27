import type { File } from '../shared/collections.js';

/**
 * In-memory stub for the `file` collection. Starts empty — until the
 * seeding pipeline runs, no rows exist. Production ugly-app wires
 * this to Postgres via the data proxy.
 */
const rows: File[] = [];

export const db = {
  file: {
    async find(filter: { tags?: { $in?: string[] } } = {}): Promise<File[]> {
      const want = filter.tags?.$in ?? null;
      if (!want) return [...rows];
      return rows.filter((r) => r.tags.some((t) => want.includes(t)));
    },
    async insert(doc: File): Promise<void> {
      rows.push({
        title: doc.title,
        text: doc.text,
        tags: doc.tags,
        createdAt: doc.createdAt,
      });
    },
    async count(): Promise<number> {
      return rows.length;
    },
  },
};
