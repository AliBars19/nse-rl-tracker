// Text helpers shared by every template (pure, no DOM).

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** HTML-escape any value (null and undefined become an empty string). */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESC[ch]);
}

/**
 * Rich text: escape, then *word* becomes <span class="acc">word</span> (the
 * accent colour) and each newline becomes <br>. Stars never span lines.
 */
export function rich(value) {
  return esc(value)
    .replace(/\r\n?/g, '\n')
    .replace(/\*([^*\n]+)\*/g, '<span class="acc">$1</span>')
    .replace(/\n/g, '<br>');
}

/** Blank lines split paragraphs; single newlines stay inside one (rich turns them into <br>). */
export function paragraphs(text) {
  return String(text ?? '').replace(/\r\n?/g, '\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
