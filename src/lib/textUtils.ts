/**
 * Text utility functions ported from js/utils.js.
 * Levenshtein distance, answer normalization, accent handling, etc.
 */

/* ------------------------------------------------------------------
 *  levenshtein(a, b) -> number
 *  Classic dynamic-programming edit distance.
 *  Ported from js/utils.js lines 13-43.
 * ------------------------------------------------------------------ */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  const matrix: number[][] = []

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i]
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        )
      }
    }
  }

  return matrix[b.length][a.length]
}

/* ------------------------------------------------------------------
 *  normalizeAnswer(text) -> string
 *  Lowercase, trim, strip common punctuation, collapse spaces.
 *  Ported from js/utils.js lines 49-57.
 * ------------------------------------------------------------------ */
export function normalizeAnswer(text: unknown): string {
  if (typeof text !== 'string') return ''
  return text
    .toLowerCase()
    .trim()
    .replace(/[¿?¡!.,;:]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/* ------------------------------------------------------------------
 *  isKorean(text) -> boolean
 *  True when the string contains at least one Hangul character.
 *  (Syllables U+AC00-U+D7AF, Jamo U+1100-U+11FF,
 *   Compat-Jamo U+3130-U+318F).
 *  Ported from js/utils.js lines 65-68.
 * ------------------------------------------------------------------ */
export function isKorean(text: unknown): boolean {
  if (typeof text !== 'string') return false
  return /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(text)
}

/* ------------------------------------------------------------------
 *  Accent map for Catalan / Spanish diacritics.
 *  Ported from js/utils.js lines 75-86.
 * ------------------------------------------------------------------ */
const ACCENT_MAP: Record<string, string> = {
  '\u00E0': 'a', '\u00E1': 'a', '\u00E2': 'a', '\u00E3': 'a', '\u00E4': 'a',
  '\u00E8': 'e', '\u00E9': 'e', '\u00EA': 'e', '\u00EB': 'e',
  '\u00EC': 'i', '\u00ED': 'i', '\u00EE': 'i', '\u00EF': 'i',
  '\u00F2': 'o', '\u00F3': 'o', '\u00F4': 'o', '\u00F5': 'o', '\u00F6': 'o',
  '\u00F9': 'u', '\u00FA': 'u', '\u00FB': 'u', '\u00FC': 'u',
  '\u00F1': 'n',
  '\u00E7': 'c',
  '\u00C0': 'a', '\u00C1': 'a', '\u00C8': 'e', '\u00C9': 'e',
  '\u00CC': 'i', '\u00CD': 'i', '\u00D2': 'o', '\u00D3': 'o',
  '\u00D9': 'u', '\u00DA': 'u', '\u00D1': 'n', '\u00C7': 'c',
}

/* ------------------------------------------------------------------
 *  stripAccents(str) -> string
 *  Removes common Catalan / Spanish diacritics.
 *  Ported from js/utils.js lines 88-92.
 * ------------------------------------------------------------------ */
export function stripAccents(str: string): string {
  return str.replace(/[^\u0000-\u007F]/g, (ch) => ACCENT_MAP[ch] || ch)
}

/* ------------------------------------------------------------------
 *  accentInsensitiveCompare(a, b) -> boolean
 *  Compares two strings ignoring common diacritics.
 *  Ported from js/utils.js lines 94-97.
 * ------------------------------------------------------------------ */
export function accentInsensitiveCompare(a: unknown, b: unknown): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  return stripAccents(normalizeAnswer(a)) === stripAccents(normalizeAnswer(b))
}

/* ------------------------------------------------------------------
 *  escapeHtml(text) -> string
 *  Prevents XSS when injecting user / content strings.
 *  Ported from js/utils.js lines 111-116.
 * ------------------------------------------------------------------ */
const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function escapeHtml(text: unknown): string {
  if (typeof text !== 'string') return ''
  return text.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch])
}
