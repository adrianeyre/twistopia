import type { RootState } from '@react-three/fiber';
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import type { ParkSession } from '../session/park-session.ts';

/** Copies pictures out of the 3D view. They stay on this device. */

/** The widest picture that photo mode takes, in pixels. Any more can be too much for a phone. */
const WIDEST = 3840;
/** The shape and the most pixels of a picture taken on a Ride. */
const PORTRAIT = { aspect: 4 / 3, widest: 1200 } as const;

type Drawing = Pick<RootState, 'gl' | 'scene' | 'camera' | 'size'>;

/** Copies part of what has just been drawn. It must run before the browser shows the frame. */
function copy(gl: WebGLRenderer, width: number, height: number, widest: number): Promise<Blob> {
  const share = Math.min(1, widest / width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * share);
  canvas.height = Math.round(height * share);
  const source = gl.domElement;
  // The corner that the viewport starts from is at the bottom of the canvas.
  canvas
    .getContext('2d')
    ?.drawImage(
      source,
      0,
      source.height - height,
      width,
      height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  return new Promise((resolve, reject) => {
    canvas.toBlob((picture) => {
      if (picture) resolve(picture);
      else reject(new Error('The browser could not make a picture.'));
    }, 'image/png');
  });
}

/** Draws the park as it is now, as sharply as the screen could show it, and copies that. */
export function photograph({ gl, scene, camera, size }: Drawing): Promise<Blob> {
  const before = gl.getPixelRatio();
  const wanted = Math.max(
    before,
    Math.min(WIDEST / size.width, Math.max(2, window.devicePixelRatio)),
  );
  try {
    gl.setPixelRatio(wanted);
    gl.render(scene, camera);
    return copy(gl, gl.domElement.width, gl.domElement.height, WIDEST);
  } finally {
    // The screen is put back before the browser can show anything else.
    gl.setPixelRatio(before);
    gl.render(scene, camera);
  }
}

/** Draws the Avatar from beside the track. The usual view is drawn over it in the same frame. */
export function takePortrait(
  { gl, scene, camera: usual, size }: Drawing,
  { place, keep }: NonNullable<ReturnType<ParkSession['takePortrait']>>,
  prepare: (camera: PerspectiveCamera, screenHeight: number) => void,
): void {
  const camera = usual as PerspectiveCamera;
  const { fov, aspect } = camera;
  const ratio = gl.getPixelRatio();
  const width = Math.floor(Math.min(size.width, size.height * PORTRAIT.aspect));
  const height = Math.floor(width / PORTRAIT.aspect);
  camera.position.copy(place.position);
  camera.quaternion.copy(place.rotation);
  camera.fov = place.fieldOfView;
  camera.aspect = PORTRAIT.aspect;
  camera.updateProjectionMatrix();
  try {
    prepare(camera, height * ratio);
    gl.setViewport(0, 0, width, height);
    gl.render(scene, camera);
    const [across, down] = [Math.floor(width * ratio), Math.floor(height * ratio)];
    // Without a picture there is simply one less to choose from.
    copy(gl, across, down, PORTRAIT.widest).then(keep, () => undefined);
  } finally {
    gl.setViewport(0, 0, size.width, size.height);
    camera.fov = fov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
}
