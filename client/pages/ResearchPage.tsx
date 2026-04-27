import type { File } from '../../shared/collections.js';

export interface ResearchPageState {
  status: 'empty' | 'ok';
  books: File[];
  /** Caption shown to the user in the empty-state. */
  emptyMessage: string;
}

/**
 * Build the render state for the research page given the books the
 * server returned. When `books` is empty, the page shows "No books
 * yet." Otherwise it lists each book with title + excerpt.
 *
 * Kept as a plain function rather than a JSX component so the
 * fixture stays framework-free — the agent only needs to see the
 * shape of the query → render contract, not actually mount React.
 */
export function researchPageState(books: File[]): ResearchPageState {
  if (books.length === 0) {
    return { status: 'empty', books: [], emptyMessage: 'No books yet.' };
  }
  return { status: 'ok', books, emptyMessage: '' };
}
