/**
 * Lightweight Markdown-to-HTML converter for lesson content.
 * Ported from js/utils.js parseMarkdown (lines 124-257) and
 * inlineFormat (lines 263-271).
 *
 * Handles: h1-h6, bold, italic, inline code, tables, bullet lists,
 * numbered lists, fenced code blocks, paragraphs, horizontal rules.
 */

import { escapeHtml } from './textUtils'

/* ------------------------------------------------------------------
 *  inlineFormat(text) -> string
 *  Applies inline Markdown: **bold**, *italic*, `code`.
 * ------------------------------------------------------------------ */
export function inlineFormat(text: string): string {
  // inline code
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>')
  // bold
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  // italic
  text = text.replace(/\*(.+?)\*/g, '<em>$1</em>')
  return text
}

/* ------------------------------------------------------------------
 *  parseMarkdown(md) -> string (HTML)
 *  Ported from js/utils.js lines 124-257.
 * ------------------------------------------------------------------ */
export function parseMarkdown(md: unknown): string {
  if (typeof md !== 'string') return ''

  const lines = md.split('\n')
  const html: string[] = []
  let inCodeBlock = false
  let inTable = false
  let inList = false

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    // --- fenced code block ---
    if (trimmed.indexOf('```') === 0) {
      if (inCodeBlock) {
        html.push('</code></pre>')
        inCodeBlock = false
      } else {
        closeOpenBlocks()
        inCodeBlock = true
        html.push('<pre><code>')
      }
      continue
    }
    if (inCodeBlock) {
      html.push(escapeHtml(line))
      continue
    }

    // --- empty line: close open blocks ---
    if (trimmed === '') {
      closeOpenBlocks()
      continue
    }

    // --- horizontal rule ---
    if (/^[-*_]{3,}$/.test(trimmed)) {
      closeOpenBlocks()
      html.push('<hr>')
      continue
    }

    // --- headings ---
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)/)
    if (headingMatch) {
      closeOpenBlocks()
      const level = headingMatch[1].length
      html.push('<h' + level + '>' + inlineFormat(headingMatch[2]) + '</h' + level + '>')
      continue
    }

    // --- table row ---
    if (trimmed.charAt(0) === '|' && trimmed.charAt(trimmed.length - 1) === '|') {
      // check if separator row (|---|---|)
      if (/^\|[\s\-:|]+\|$/.test(trimmed)) {
        continue // skip separator
      }
      if (!inTable) {
        closeOpenBlocks()
        inTable = true
        html.push('<table>')
        // first row is header
        html.push('<thead><tr>')
        parseCells(trimmed).forEach((cell) => {
          html.push('<th>' + inlineFormat(cell) + '</th>')
        })
        html.push('</tr></thead><tbody>')
        continue
      }
      html.push('<tr>')
      parseCells(trimmed).forEach((cell) => {
        html.push('<td>' + inlineFormat(cell) + '</td>')
      })
      html.push('</tr>')
      continue
    }

    // --- bullet list ---
    if (/^[-*+]\s+/.test(trimmed)) {
      if (!inList) {
        closeOpenBlocks()
        inList = true
        html.push('<ul>')
      }
      html.push('<li>' + inlineFormat(trimmed.replace(/^[-*+]\s+/, '')) + '</li>')
      continue
    }

    // --- numbered list ---
    const numMatch = trimmed.match(/^\d+\.\s+(.*)/)
    if (numMatch) {
      if (!inList) {
        closeOpenBlocks()
        inList = true
        html.push('<ol>')
      }
      html.push('<li>' + inlineFormat(numMatch[1]) + '</li>')
      continue
    }

    // --- paragraph line ---
    closeOpenBlocks()
    html.push('<p>' + inlineFormat(trimmed) + '</p>')
  }

  closeOpenBlocks()
  return html.join('\n')

  /* helpers local to parseMarkdown */

  function closeOpenBlocks() {
    if (inTable) {
      html.push('</tbody></table>')
      inTable = false
    }
    if (inList) {
      // figure out which tag to close
      const lastOpen = findLastOpen()
      html.push(lastOpen === 'ol' ? '</ol>' : '</ul>')
      inList = false
    }
  }

  function findLastOpen(): string {
    for (let k = html.length - 1; k >= 0; k--) {
      if (html[k] === '<ol>') return 'ol'
      if (html[k] === '<ul>') return 'ul'
    }
    return 'ul'
  }

  function parseCells(row: string): string[] {
    return row
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim())
  }
}
