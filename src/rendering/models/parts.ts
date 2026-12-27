import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { PartPose } from '../../simulation/rides/engine.ts';

const position = new Vector3();
const rotation = new Quaternion();
const euler = new Euler();
const ONE = new Vector3(1, 1, 1);

/** Turns a part's pose into a matrix, measured from the middle of the Ride. */
export function partMatrix(
  { position: at, yaw, pitch = 0, roll }: PartPose,
  out: Matrix4,
): Matrix4 {
  euler.set(pitch, yaw, roll, 'YXZ');
  return out.compose(position.set(at.x, at.y, at.z), rotation.setFromEuler(euler), ONE);
}
