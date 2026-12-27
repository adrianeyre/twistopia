import type { AssetCredit, Credits, LibraryCredit } from '../../scripts/credits.ts';
import { Link } from './Link.tsx';

const KINDS = { model: 'Models', texture: 'Pictures', sound: 'Sounds', font: 'Fonts' } as const;
const LICENCES: Readonly<Record<string, { readonly name: string; readonly link?: string }>> = {
  'CC0-1.0': { name: 'CC0 1.0', link: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  'CC-BY-3.0': { name: 'CC BY 3.0', link: 'https://creativecommons.org/licenses/by/3.0/' },
  'CC-BY-4.0': { name: 'CC BY 4.0', link: 'https://creativecommons.org/licenses/by/4.0/' },
  'Own work': { name: 'Made for Twistopia. All rights reserved' },
};

function Asset({ title, author, source, licence, changes }: AssetCredit) {
  const { name, link } = LICENCES[licence] ?? { name: licence };
  return (
    <li>
      <strong>{title}</strong> by {author}. <Link to={source}>{`Source of ${title}`}</Link>.
      Licence: {link ? <Link to={link}>{name}</Link> : name}. Changes: {changes}.
    </li>
  );
}

function Library({ name, version, licence, source, text }: LibraryCredit) {
  return (
    <li>
      <strong>{name}</strong> {version}. <Link to={source}>{`Source of ${name}`}</Link>. Licence:{' '}
      {licence}.
      {text && (
        <details>
          <summary>The licence of {name}</summary>
          <pre>{text}</pre>
        </details>
      )}
    </li>
  );
}

/** Everybody whose work is in the game. Work by other people comes first. */
export function CreditsList({ assets, libraries }: Credits) {
  const others = assets.filter(({ licence }) => licence !== 'Own work');
  const own = assets.filter(({ licence }) => licence === 'Own work');
  return (
    <>
      <p>Twistopia is by Adrian Eyre. Its models, sounds and music are made by its own code.</p>
      {others.length > 0 && (
        <section aria-labelledby="credits-others">
          <h3 id="credits-others">With thanks to</h3>
          <ul className="credits">
            {others.map((asset) => (
              <Asset key={asset.file} {...asset} />
            ))}
          </ul>
        </section>
      )}
      <h3>Open-source code</h3>
      <ul className="credits">
        {libraries.map((library) => (
          <Library key={`${library.name} ${library.version}`} {...library} />
        ))}
      </ul>
      <h3>Made for Twistopia</h3>
      {(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((kind) => {
        const ofKind = own.filter((asset) => asset.kind === kind);
        if (ofKind.length === 0) return null;
        return (
          <details key={kind}>
            <summary>
              {KINDS[kind]} ({ofKind.length})
            </summary>
            <ul className="credits">
              {ofKind.map((asset) => (
                <Asset key={asset.file} {...asset} />
              ))}
            </ul>
          </details>
        );
      })}
    </>
  );
}
