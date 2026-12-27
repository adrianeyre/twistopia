import { useEffect, useState } from 'react';
import { PICTURE, pictureOf } from '../pictures.ts';
import type { Subject } from '../pictures.ts';
import type { CoasterDesign } from '../simulation/building/objects.ts';
import { photograph } from '../stores/pictures.ts';
import { TrackPicture } from './TrackPicture.tsx';

/** A photograph of something in a menu. The words beside it say all that it shows. */
export function Picture({ of }: { readonly of: Subject }) {
  const address = pictureOf(of);
  return address ? <Photograph address={address} /> : null;
}

const Photograph = ({ address }: { readonly address: string }) => (
  <img
    className="picture"
    src={address}
    alt=""
    width={PICTURE.width}
    height={PICTURE.height}
    loading="lazy"
    decoding="async"
    draggable={false}
  />
);

/** A photograph of the Player's own design. A drawing of its track stands in until it is ready. */
export function DesignPicture({
  design,
  colour,
}: {
  readonly design: CoasterDesign;
  readonly colour: string;
}) {
  const [address, setAddress] = useState<string>();
  useEffect(() => {
    let isHere = true;
    photograph(design).then(
      (taken) => isHere && setAddress(taken),
      // The drawing stays.
      () => undefined,
    );
    return () => {
      isHere = false;
    };
  }, [design]);
  return address ? (
    <Photograph address={address} />
  ) : (
    <TrackPicture design={design} colour={colour} />
  );
}
