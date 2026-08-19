import DOMPurify from 'isomorphic-dompurify';

/**
 * Strips all HTML/script content from a string before it's rendered.
 * Use this anywhere user-generated text is displayed — names, resume
 * data, interview transcripts, AI feedback text, etc.
 *
 * Even though the backend now sanitizes on write, this is a second
 * layer of defense in case data was written before that middleware
 * existed, or arrives from any other source.
 */
export function sanitizeText(value: string | null | undefined): string {
  if (!value) return '';
  return DOMPurify.sanitize(value, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
}