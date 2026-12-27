import type { DefinitionFor } from '../content/schema.ts';

/** What a Ride that travels round the park can run on. */
export type TrackKind = DefinitionFor<'transport'>['motion']['track']['kind'];

const ON_GROUND: readonly TrackKind[] = ['rail', 'road', 'tram', 'canal'];
const ON_POSTS: readonly TrackKind[] = ['beam', 'trestle'];

/** True for a way along the ground, which people and paths cannot cross. */
export const isGroundKind = (kind: TrackKind): boolean => ON_GROUND.includes(kind);

/** True for a way that stands on posts right underneath it. */
export const isOnPosts = (kind: TrackKind): boolean => ON_POSTS.includes(kind);
