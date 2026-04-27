import { z } from 'zod';

// Generic "file" collection that stores text content with a tags array.
// Rows persisted via the seeding pipeline are expected to have
// `tags: ['bahai-text']` so the /research page query can find them.
export const FileSchema = z.object({
  title: z.string(),
  text: z.string(),
  tags: z.array(z.string()),
  createdAt: z.number(),
});

export type File = z.infer<typeof FileSchema>;

export const collections = {
  file: {
    schema: FileSchema,
  },
};
