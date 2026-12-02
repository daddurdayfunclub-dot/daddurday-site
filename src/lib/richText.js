// src/lib/richText.js
// Safe rendering of editor HTML, plus converters for older plain-text content.

import DOMPurify from 'dompurify'

const VIDEO_SRC = /^https:\/\/(www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/

DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe') {
    const src = node.getAttribute('src') || ''
    if (!VIDEO_SRC.test(src)) node.parentNode?.removeChild(node)
  }
})
DOMPurify.addHook('afterSanitizeAttributes', node => {
  if (node.tagName === 'A') {
    const href = node.getAttribute('href') || ''
    if (/^https?:/i.test(href) && !href.includes(window.location.host)) {
      node.setAttribute('target', '_blank')
      node.setAttribute('rel', 'noopener noreferrer')
    }
  }
})

export function sanitizeHtml(html) {
  return DOMPurify.sanitize(html || '', {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'loading', 'target', 'data-video'],
    FORBID_ATTR: ['style', 'onerror', 'onclick']
  })
}

export const looksLikeHtml = s => typeof s === 'string' && /^\s*<(p|h[1-6]|ul|ol|blockquote|figure|div|img)[\s>]/i.test(s)

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Older blog posts: blank-line paragraphs, **bold**, "- " bullets
export function legacyTextToHtml(text = '') {
  return text.split('\n\n').map(block => {
    const b = block.trim()
    if (!b) return ''
    if (/^\*\*[^*]+\*\*:?$/.test(b)) return `<h3>${esc(b.replace(/\*\*/g, ''))}</h3>`
    const lines = b.split('\n')
    if (lines.every(l => l.trim().startsWith('- '))) {
      return '<ul>' + lines.map(l => `<li><p>${esc(l.trim().slice(2))}</p></li>`).join('') + '</ul>'
    }
    const bold = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    if (lines.length > 1 && lines.slice(1).every(l => l.trim().startsWith('- '))) {
      return `<p>${bold(lines[0])}</p><ul>` + lines.slice(1).map(l => `<li><p>${esc(l.trim().slice(2))}</p></li>`).join('') + '</ul>'
    }
    return `<p>${bold(b).replace(/\n/g, '<br>')}</p>`
  }).join('')
}

// Older activity guides: { overview, sections: [{ title, items }] }
export function sectionsToHtml(content = {}) {
  let html = content.overview ? `<p>${esc(content.overview)}</p>` : ''
  for (const s of content.sections || []) {
    html += `<h2>${esc(s.title)}</h2><ul>` + (s.items || []).map(i => `<li><p>${esc(i)}</p></li>`).join('') + '</ul>'
  }
  return html
}
