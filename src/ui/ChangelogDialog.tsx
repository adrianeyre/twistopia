import { useEffect, useState } from 'react';
import { DocumentDialog } from './DocumentDialog.tsx';
import { Link } from './Link.tsx';
import { blocksOf } from './markdown.ts';
import type { Block, Inline } from './markdown.ts';

function Words({ words }: { readonly words: readonly Inline[] }) {
  return words.map((part, index) => {
    switch (part.kind) {
      case 'strong':
        return <strong key={index}>{part.text}</strong>;
      case 'code':
        return <code key={index}>{part.text}</code>;
      case 'link':
        return (
          <Link key={index} to={part.to}>
            {part.text}
          </Link>
        );
      case 'text':
        return part.text;
    }
  });
}

function BlockView({ block }: { readonly block: Block }) {
  if (block.kind === 'paragraph') {
    return (
      <p>
        <Words words={block.words} />
      </p>
    );
  }
  if (block.kind === 'list') {
    return (
      <ul>
        {block.items.map((words, index) => (
          <li key={index}>
            <Words words={words} />
          </li>
        ))}
      </ul>
    );
  }
  // The dialog's own title is the level above the releases.
  return block.level <= 2 ? (
    <h3>
      <Words words={block.words} />
    </h3>
  ) : (
    <h4>
      <Words words={block.words} />
    </h4>
  );
}

/** What changed in each version, from CHANGELOG.md, which every release adds to. */
export function ChangelogDialog({ onClose }: { readonly onClose: () => void }) {
  const [blocks, setBlocks] = useState<readonly Block[] | 'failed'>();
  useEffect(() => {
    // It grows with every release, so only somebody who opens it downloads it.
    import('../../CHANGELOG.md?raw').then(
      // The dialog has a title already.
      ({ default: text }) => setBlocks(blocksOf(text.replace(/^# .*\n/, ''))),
      () => setBlocks('failed'),
    );
  }, []);
  return (
    <DocumentDialog title="Changelog" onClose={onClose}>
      <p>You are playing version {__APP_VERSION__}.</p>
      {blocks === undefined && <p role="status">Opening the changelog…</p>}
      {blocks === 'failed' && (
        <p role="alert">
          The changelog could not be loaded. Check your connection, then try again.
        </p>
      )}
      {typeof blocks === 'object' &&
        blocks.map((block, index) => <BlockView key={index} block={block} />)}
    </DocumentDialog>
  );
}
