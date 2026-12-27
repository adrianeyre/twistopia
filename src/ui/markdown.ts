/**
 * Reads the small part of Markdown that release notes use. It gives back plain data, never HTML,
 * so nothing in a commit message can add anything to the page.
 */

export type Inline =
  | { readonly kind: 'text' | 'strong' | 'code'; readonly text: string }
  | { readonly kind: 'link'; readonly text: string; readonly to: string };

export type Block =
  | { readonly kind: 'heading'; readonly level: number; readonly words: readonly Inline[] }
  | { readonly kind: 'paragraph'; readonly words: readonly Inline[] }
  | { readonly kind: 'list'; readonly items: readonly (readonly Inline[])[] };

const INLINE = /\*\*(?<strong>.+?)\*\*|`(?<code>[^`]+)`|\[(?<text>[^\]]*)\]\((?<to>[^)\s]+)\)/g;

export function inlineOf(line: string): Inline[] {
  const found: Inline[] = [];
  let at = 0;
  for (const match of line.matchAll(INLINE)) {
    if (match.index > at) found.push({ kind: 'text', text: line.slice(at, match.index) });
    at = match.index + match[0].length;
    const { strong, code, text = '', to } = match.groups ?? {};
    if (strong !== undefined) found.push({ kind: 'strong', text: strong });
    else if (code !== undefined) found.push({ kind: 'code', text: code });
    // Only web addresses become links, so `javascript:` and the like stay as words.
    else if (to?.startsWith('https://')) found.push({ kind: 'link', text, to });
    else found.push({ kind: 'text', text });
  }
  if (at < line.length) found.push({ kind: 'text', text: line.slice(at) });
  return found;
}

export function blocksOf(markdown: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let items: string[] = [];
  const finish = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', words: inlineOf(paragraph.join(' ')) });
    }
    if (items.length > 0) blocks.push({ kind: 'list', items: items.map(inlineOf) });
    paragraph = [];
    items = [];
  };
  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const item = /^\s*[*-]\s+(.+)$/.exec(line);
    if (heading) {
      finish();
      const [, marks = '', words = ''] = heading;
      blocks.push({ kind: 'heading', level: marks.length, words: inlineOf(words) });
    } else if (item) {
      if (paragraph.length > 0) finish();
      items.push(item[1] ?? '');
    } else if (line.trim() === '') {
      finish();
    } else if (items.length > 0) {
      // A long item carries on over the next line.
      items.push(`${items.pop() ?? ''} ${line.trim()}`);
    } else {
      paragraph.push(line.trim());
    }
  }
  finish();
  return blocks;
}
