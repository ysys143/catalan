/* ============================================================
 *  utils.js  -  Utility helpers for the Barcelona Language App
 *  Loaded first; every symbol is on the global (window) scope.
 * ============================================================ */

(function (global) {
  'use strict';

  /* ----------------------------------------------------------
   *  levenshtein(a, b) -> number
   *  Classic dynamic-programming edit distance.
   * ---------------------------------------------------------- */
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;

    var matrix = [];
    var i, j;

    for (i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }
    for (j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }

    for (i = 1; i <= b.length; i++) {
      for (j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          );
        }
      }
    }

    return matrix[b.length][a.length];
  }

  /* ----------------------------------------------------------
   *  normalizeAnswer(text) -> string
   *  Lowercase, trim, strip common punctuation, collapse spaces.
   * ---------------------------------------------------------- */
  function normalizeAnswer(text) {
    if (typeof text !== 'string') return '';
    return text
      .toLowerCase()
      .trim()
      .replace(/[¿?¡!.,;:]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* ----------------------------------------------------------
   *  isKorean(text) -> boolean
   *  True when the string contains at least one Hangul character
   *  (Syllables U+AC00-U+D7AF, Jamo U+1100-U+11FF,
   *   Compat-Jamo U+3130-U+318F).
   * ---------------------------------------------------------- */
  function isKorean(text) {
    if (typeof text !== 'string') return false;
    return /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(text);
  }

  /* ----------------------------------------------------------
   *  accentInsensitiveCompare(a, b) -> boolean
   *  Compares two strings ignoring common Catalan / Spanish
   *  diacritics.  Returns true when they match.
   * ---------------------------------------------------------- */
  var ACCENT_MAP = {
    '\u00E0': 'a', '\u00E1': 'a', '\u00E2': 'a', '\u00E3': 'a', '\u00E4': 'a',
    '\u00E8': 'e', '\u00E9': 'e', '\u00EA': 'e', '\u00EB': 'e',
    '\u00EC': 'i', '\u00ED': 'i', '\u00EE': 'i', '\u00EF': 'i',
    '\u00F2': 'o', '\u00F3': 'o', '\u00F4': 'o', '\u00F5': 'o', '\u00F6': 'o',
    '\u00F9': 'u', '\u00FA': 'u', '\u00FB': 'u', '\u00FC': 'u',
    '\u00F1': 'n',
    '\u00E7': 'c',
    '\u00C0': 'a', '\u00C1': 'a', '\u00C8': 'e', '\u00C9': 'e',
    '\u00CC': 'i', '\u00CD': 'i', '\u00D2': 'o', '\u00D3': 'o',
    '\u00D9': 'u', '\u00DA': 'u', '\u00D1': 'n', '\u00C7': 'c'
  };

  function stripAccents(str) {
    return str.replace(/[^\u0000-\u007F]/g, function (ch) {
      return ACCENT_MAP[ch] || ch;
    });
  }

  function accentInsensitiveCompare(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    return stripAccents(normalizeAnswer(a)) === stripAccents(normalizeAnswer(b));
  }

  /* ----------------------------------------------------------
   *  escapeHtml(text) -> string
   *  Prevents XSS when injecting user / content strings.
   * ---------------------------------------------------------- */
  var HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  function escapeHtml(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/[&<>"']/g, function (ch) {
      return HTML_ESCAPE_MAP[ch];
    });
  }

  /* ----------------------------------------------------------
   *  parseMarkdown(md) -> string (HTML)
   *  Lightweight converter for lesson-format Markdown.
   *  Handles: headings, bold, italic, tables, bullet lists,
   *  fenced code blocks, inline code, and paragraphs.
   * ---------------------------------------------------------- */
  function parseMarkdown(md) {
    if (typeof md !== 'string') return '';

    var lines = md.split('\n');
    var html = [];
    var inCodeBlock = false;
    var inTable = false;
    var inList = false;
    var i, line, trimmed;

    for (i = 0; i < lines.length; i++) {
      line = lines[i];
      trimmed = line.trim();

      // --- fenced code block ---
      if (trimmed.indexOf('```') === 0) {
        if (inCodeBlock) {
          html.push('</code></pre>');
          inCodeBlock = false;
        } else {
          closeOpenBlocks();
          inCodeBlock = true;
          html.push('<pre><code>');
        }
        continue;
      }
      if (inCodeBlock) {
        html.push(escapeHtml(line));
        continue;
      }

      // --- empty line: close open blocks ---
      if (trimmed === '') {
        closeOpenBlocks();
        continue;
      }

      // --- headings ---
      var headingMatch = trimmed.match(/^(#{1,6})\s+(.*)/);
      if (headingMatch) {
        closeOpenBlocks();
        var level = headingMatch[1].length;
        html.push('<h' + level + '>' + inlineFormat(headingMatch[2]) + '</h' + level + '>');
        continue;
      }

      // --- table row ---
      if (trimmed.charAt(0) === '|' && trimmed.charAt(trimmed.length - 1) === '|') {
        // check if separator row (|---|---|)
        if (/^\|[\s\-:|]+\|$/.test(trimmed)) {
          continue; // skip separator
        }
        if (!inTable) {
          closeOpenBlocks();
          inTable = true;
          html.push('<table>');
          // first row is header
          html.push('<thead><tr>');
          parseCells(trimmed).forEach(function (cell) {
            html.push('<th>' + inlineFormat(cell) + '</th>');
          });
          html.push('</tr></thead><tbody>');
          continue;
        }
        html.push('<tr>');
        parseCells(trimmed).forEach(function (cell) {
          html.push('<td>' + inlineFormat(cell) + '</td>');
        });
        html.push('</tr>');
        continue;
      }

      // --- bullet list ---
      if (/^[-*+]\s+/.test(trimmed)) {
        if (!inList) {
          closeOpenBlocks();
          inList = true;
          html.push('<ul>');
        }
        html.push('<li>' + inlineFormat(trimmed.replace(/^[-*+]\s+/, '')) + '</li>');
        continue;
      }

      // --- numbered list ---
      var numMatch = trimmed.match(/^\d+\.\s+(.*)/);
      if (numMatch) {
        if (!inList) {
          closeOpenBlocks();
          inList = true;
          html.push('<ol>');
        }
        html.push('<li>' + inlineFormat(numMatch[1]) + '</li>');
        continue;
      }

      // --- paragraph line (accumulate) ---
      closeOpenBlocks();
      html.push('<p>' + inlineFormat(trimmed) + '</p>');
    }

    closeOpenBlocks();
    return html.join('\n');

    /* helpers local to parseMarkdown */

    function closeOpenBlocks() {
      if (inTable) {
        html.push('</tbody></table>');
        inTable = false;
      }
      if (inList) {
        // figure out which tag to close
        var lastOpen = findLastOpen();
        html.push(lastOpen === 'ol' ? '</ol>' : '</ul>');
        inList = false;
      }
    }

    function findLastOpen() {
      for (var k = html.length - 1; k >= 0; k--) {
        if (html[k] === '<ol>') return 'ol';
        if (html[k] === '<ul>') return 'ul';
      }
      return 'ul';
    }

    function parseCells(row) {
      return row
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map(function (c) { return c.trim(); });
    }
  }

  /* ----------------------------------------------------------
   *  inlineFormat(text) -> string
   *  Applies inline Markdown: **bold**, *italic*, `code`.
   * ---------------------------------------------------------- */
  function inlineFormat(text) {
    // inline code
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
    // bold
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // italic
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
    return text;
  }

  /* ----------------------------------------------------------
   *  Export everything to global scope
   * ---------------------------------------------------------- */
  global.levenshtein = levenshtein;
  global.normalizeAnswer = normalizeAnswer;
  global.isKorean = isKorean;
  global.accentInsensitiveCompare = accentInsensitiveCompare;
  global.stripAccents = stripAccents;
  global.escapeHtml = escapeHtml;
  global.parseMarkdown = parseMarkdown;
  global.inlineFormat = inlineFormat;

})(window);
