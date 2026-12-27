import { Euler, Quaternion, Vector3 } from 'three';
import { BuildController } from '../build/controller.ts';
import { walk, walkDirection } from '../explore/avatar.ts';
import type { Park } from '../explore/avatar.ts';
import { Controls } from '../explore/controls.ts';
import { placeBehind } from '../explore/follow-camera.ts';
import type { Buried, Look } from '../explore/follow-camera.ts';
import { MomentWatcher, portraitOf } from '../explore/moments.ts';
import { PhotoCamera } from '../explore/photo-camera.ts';
import { CHASE_DISTANCE, FIELD_OF_VIEW, rideCamera } from '../explore/ride-camera.ts';
import { insideRide, wallsAround } from '../explore/inside.ts';
import type { InsideRide } from '../explore/inside.ts';
import { Walkable, enclosuresOf } from '../explore/walkable.ts';
import { actionForKey } from '../input/actions.ts';
import type { Action } from '../input/actions.ts';
import { sticks } from '../input/pad.ts';
import { thumb } from '../input/thumb.ts';
import type { Ground } from '../simulation/building/ground.ts';
import { ParkLayout, pointOnLine } from '../simulation/building/layout.ts';
import {
  counterOf,
  doorwaysOf,
  isAttraction,
  middleOf,
  nameOf,
} from '../simulation/building/objects.ts';
import { HOME_PLOTS, parkBounds } from '../simulation/building/plots.ts';
import type { Buildable, PlacedObject, PlacedRide } from '../simulation/building/objects.ts';
import type { Speed } from '../simulation/calendar.ts';
import type { Command } from '../simulation/commands.ts';
import { productOf } from '../simulation/carrying.ts';
import type { Place } from '../simulation/content/schema.ts';
import { BumpScore } from '../games/dodgems.ts';
import { gameAt } from '../games/games.ts';
import { useScores } from '../stores/scores.ts';
import { rideDefinition } from '../simulation/content/catalogue.ts';
import { styleOf } from '../simulation/coaster/styles.ts';

import { GATE, tileMiddle, toPark } from '../simulation/grid.ts';
import type { Spot } from '../simulation/grid.ts';
import type { SeatPose, Steering } from '../simulation/rides/engine.ts';
import { motionFor } from '../simulation/rides/placed.ts';
import { VISITOR, VISITOR_FIELDS } from '../simulation/snapshot.ts';
import { endSeat } from '../simulation/rides/seats.ts';
import type { LayoutSnapshot, Snapshot } from '../simulation/snapshot.ts';
import type { Vector } from '../simulation/vector.ts';
import { LEVEL_TRACK, resetGame, selectedObject, tell, useGame } from '../stores/game.ts';
import type { Nearby, Selection } from '../stores/game.ts';
import { isMotionReduced, isShakeReduced, useSettings } from '../stores/settings.ts';
import {
  addPicture,
  clearPictures,
  pictureName,
  saveToDevice,
  showPictures,
} from '../stores/album.ts';
import { SimulationClient } from '../worker/client.ts';
import type { Start } from '../worker/client.ts';
import type { PlaybackView } from '../worker/playback.ts';
import { seatInView } from './riding.ts';

const UPDATES_PER_SECOND = 5;
const READOUTS_PER_SECOND = 6;
const TURNING_PER_SECOND = 12;
const SHOULDER_HEIGHT = 1.6;
const FOLLOW_DISTANCE = 5;
const FOLLOW_INDOORS = 2.4;
const NOT_BURIED: Buried = () => false;
/** How close the Avatar must be to use something, in metres. */
const REACH = 3.2;
const DOWNWARD = -0.14;
/** The time from one bite to the next. */
const BITE_SECONDS = 0.7;
/** The time that the camera takes to fly between the two views. */
const FLIGHT_SECONDS = 0.9;

export interface CameraPlace {
  readonly position: Vector3;
  readonly rotation: Quaternion;
  readonly fieldOfView: number;
}

/** Takes pictures of the park. Only the 3D view can do it, so that is what sets it. */
export type Photographer = () => Promise<Blob>;

/** How fast the arrow keys turn the view in photo mode, in mouse pixels each second. */
const PHOTO_TURNING = 420;
/** How fast the keys zoom in photo mode, as a share for each second. */
const PHOTO_ZOOMING = 0.8;

export interface AvatarPlace {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
  readonly walked: number;
}

/**
 * One visit to one park. It joins the Worker's snapshots to the Player's controls, in both views.
 * The Avatar walks here on the page, so that it responds on the very next frame (ADR 0002).
 */
export class ParkSession {
  readonly controls: Controls;
  readonly build: BuildController;
  /** What to draw in this frame. */
  view: PlaybackView | undefined;
  layout: LayoutSnapshot | undefined;
  avatar: AvatarPlace;
  /** The seat that the Avatar is in during this frame. */
  riding: SeatPose | undefined;
  /** The Ride that the Avatar is walking round, if it is in one. */
  #exploring: { readonly id: number; readonly place: InsideRide } | undefined;
  #steering: Steering = { right: 0, ahead: 0 };
  #listener: ((text: string) => void) | undefined;
  #photographer: Photographer | undefined;
  /** The camera of photo mode, while it is on. */
  photo: PhotoCamera | undefined;
  /** Where the Player looked before photo mode, and whether it has stopped the park. */
  #beforePhoto: { readonly look: Look; readonly speed: Speed } | undefined;
  #watcher: { readonly ride: number; readonly moments: MomentWatcher } | undefined;
  #portrait: { readonly place: CameraPlace; readonly ride: string } | undefined;
  readonly #client: SimulationClient;
  #park: ParkLayout | undefined;
  #walkable: Walkable | undefined;
  #walkableVersion = -1;
  #lastUpdate = 0;
  #lastReadout = 0;
  /** When the Avatar last took a bite, by `#seconds`. */
  #bittenAt = -Infinity;
  #seconds = 0;
  #selectNewest = false;
  /** The newest news that the Player has been told, or undefined before the first snapshot. */
  #lastNews: number | undefined;
  #hasEnteredExplore = false;
  #flight: { from: CameraPlace; seconds: number } | undefined;
  #lastCamera: CameraPlace | undefined;
  /** True if photo mode was asked for before there was a picture to start from. */
  #wantsPhoto = false;
  /** Where to put the Avatar once it is out of a queue or off a Ride. */
  #destination: { place: { x: number; z: number }; facing: number } | undefined;
  /** Set when a command ends the time in a queue or on a Ride, so the Avatar is put down safely. */
  #leaving: number | undefined;
  /** The speed to go back to when the 3D view returns. */
  #speedBefore: Speed = 'normal';
  readonly #surface: HTMLElement;
  readonly #zoomPhoto = (event: WheelEvent) => {
    if (!this.photo) return;
    event.preventDefault();
    this.photo.zoom(Math.exp(event.deltaY * (event.deltaMode === 1 ? 0.04 : 0.0012)));
  };
  readonly #saveWhenHidden = () => {
    if (document.visibilityState === 'hidden') void this.#client.save();
  };

  constructor(surface: HTMLElement, start: Start) {
    resetGame(this);
    const gate = tileMiddle(GATE);
    this.avatar = { x: gate.x, y: 0, z: gate.z - 2, facing: 0, walked: 0 };
    this.controls = new Controls(
      surface,
      { yaw: 0, pitch: DOWNWARD },
      {
        onKey: (event) => this.#key(event),
        capturesMouse: () => useGame.getState().view === 'explore' && !this.photo,
        dragsToLook: (pointer) =>
          this.photo !== undefined ||
          (pointer === 'touch' && useGame.getState().view === 'explore'),
        onPinch: (spread) => this.photo?.zoom(1 / spread),
      },
    );
    this.build = new BuildController(this, surface);
    this.#client = new SimulationClient(start, {
      onSnapshot: (snapshot) => this.#receive(snapshot),
      onLayout: (layout) => this.#receiveLayout(layout),
      onReport: (report, thoughts) => useGame.setState({ report, thoughts }),
      onSaved: (at, problem) => {
        const before = useGame.getState().saved?.problem;
        useGame.setState({ saved: { at, problem } });
        if (problem && problem !== before) tell(problem);
      },
      onFailed: (reason) => {
        useGame.setState({ failed: reason });
      },
    });
    surface.addEventListener('wheel', this.#zoomPhoto, { passive: false });
    this.#surface = surface;
    document.addEventListener('visibilitychange', this.#saveWhenHidden);
    // Closing a tab does not always hide it first.
    window.addEventListener('pagehide', this.#saveWhenHidden);
  }

  /** Tells screen readers about something that only shows in the 3D view. */
  announce(text: string): void {
    this.#listener?.(text);
  }

  /** Returns a function that stops listening. */
  onAnnounce(listener: (text: string) => void): () => void {
    this.#listener = listener;
    return () => {
      this.#listener = undefined;
    };
  }

  /** Stops the park for good, without saving it. */
  abandon(): void {
    this.#client.stop();
  }

  dispose(): void {
    document.removeEventListener('visibilitychange', this.#saveWhenHidden);
    window.removeEventListener('pagehide', this.#saveWhenHidden);
    this.#surface.removeEventListener('wheel', this.#zoomPhoto);
    clearPictures();
    this.build.dispose();
    this.controls.dispose();
    this.#client.stop();
    if (useGame.getState().session === this) resetGame();
  }

  /** Where the last frame was drawn from, which is also where the Player listens from. */
  get camera(): CameraPlace | undefined {
    return this.#lastCamera;
  }

  /** The shape of the ground, with its tunnels and cuttings. */
  get ground(): Ground | undefined {
    return this.#park?.ground;
  }

  object(id: number): PlacedObject | undefined {
    return this.layout?.objects.find((object) => object.id === id);
  }

  /** Asks for a change, and tells the Player why if the answer is no. Returns true if it worked. */
  async send(command: Command): Promise<boolean> {
    const refusal = await this.#client.send(command);
    if (refusal) tell(refusal);
    return !refusal;
  }

  /** Pauses and saves the park, because the Player can no longer see it. */
  goBlind(): void {
    if (useGame.getState().isBlind) return;
    useGame.setState({ isBlind: true });
    const speed = useGame.getState().live?.speed ?? 'normal';
    this.#speedBefore = speed;
    if (speed !== 'paused') this.setSpeed('paused');
    void this.save();
  }

  /** Goes on as before, once the view is back. */
  seeAgain(): void {
    if (!useGame.getState().isBlind) return;
    useGame.setState({ isBlind: false });
    if (this.#speedBefore !== 'paused') this.setSpeed(this.#speedBefore);
  }

  /** Resolves with the problem if the park could not be saved. */
  save(): Promise<string | undefined> {
    return this.#client.save();
  }

  /** Selects one thing, or nothing. The simulation then sends more about a selected Visitor. */
  select(selection: Selection | undefined): void {
    this.#client.watch(selection?.kind === 'visitor' ? selection.id : null);
    useGame.setState({ selection });
  }

  /** Moves the camera to somebody and selects them. */
  showPerson(kind: 'visitor' | 'staff', id: number): void {
    this.select({ kind, id });
    const at = this.#personAt(kind, id);
    if (at) this.build.camera.lookAt(at.x, at.z, 24);
  }

  #personAt(kind: 'visitor' | 'staff', id: number): { x: number; z: number } | undefined {
    const { view } = this;
    if (kind === 'staff') return view?.snapshot.staff.find((member) => member.id === id);
    for (let index = 0; view && index < view.visitorCount; index++) {
      const at = index * VISITOR_FIELDS;
      if (view.visitors[at + VISITOR.id] !== id) continue;
      return {
        x: view.visitors[at + VISITOR.x] as number,
        z: view.visitors[at + VISITOR.z] as number,
      };
    }
    return undefined;
  }

  async place(item: Buildable, spot: Spot): Promise<void> {
    this.#selectNewest = item.kind !== 'scenery' && item.kind !== 'facility';
    if (!(await this.send({ type: 'place', item, spot }))) {
      this.#selectNewest = false;
      return;
    }
    // Scenery and Stalls are often built in rows, so keep hold of those.
    if (item.kind === 'new-coaster') {
      useGame.setState({ tool: { kind: 'select' }, nextPiece: LEVEL_TRACK });
    } else if (['ride', 'blueprint', 'saved-blueprint'].includes(item.kind)) {
      useGame.setState({ tool: { kind: 'select' } });
    }
  }

  async deleteObject(id: number): Promise<void> {
    if (!(await this.send({ type: 'delete', id }))) return;
    const state = useGame.getState();
    if (selectedObject(state) === id) this.select(undefined);
    if (state.editing === id) useGame.setState({ editing: undefined });
  }

  async addNextPiece(): Promise<void> {
    const { editing, nextPiece, refusal } = useGame.getState();
    if (editing === undefined) return;
    if (refusal) tell(refusal);
    else await this.send({ type: 'addPiece', id: editing, piece: nextPiece });
  }

  setSpeed(speed: Speed): void {
    void this.send({ type: 'setSpeed', speed });
  }

  /** Says who takes the pictures. Returns a function that lets them go. */
  hire(photographer: Photographer): () => void {
    this.#photographer = photographer;
    return () => {
      if (this.#photographer === photographer) this.#photographer = undefined;
    };
  }

  /** Opens photo mode where the camera is now. The park carries on unless it is asked to stop. */
  beginPhoto(): void {
    const from = this.#lastCamera;
    if (this.photo) return;
    // A park that has only just opened has not been drawn yet.
    this.#wantsPhoto = !from;
    if (!from) return;
    this.controls.releaseMouse();
    this.controls.letGo();
    const { x, y } = new Euler().setFromQuaternion(from.rotation, 'YXZ');
    this.#beforePhoto = {
      look: this.controls.look,
      speed: useGame.getState().live?.speed ?? 'normal',
    };
    this.controls.look = { yaw: y, pitch: x };
    this.photo = new PhotoCamera(
      from.position,
      from.fieldOfView,
      parkBounds(this.layout?.plots ?? HOME_PLOTS),
    );
    this.#flight = undefined;
    this.build.cancelLine();
    useGame.setState({ photo: true });
  }

  endPhoto(): void {
    const before = this.#beforePhoto;
    if (!this.photo || !before) return;
    this.photo = undefined;
    this.#beforePhoto = undefined;
    this.controls.letGo();
    this.controls.look = before.look;
    // A park that was only stopped for its picture carries on.
    if (useGame.getState().live?.speed === 'paused' && before.speed !== 'paused') {
      this.setSpeed(before.speed);
    }
    useGame.setState({ photo: false });
  }

  /** Stops the park for a picture, or lets it carry on. */
  freeze(isFrozen: boolean): void {
    const before = this.#beforePhoto?.speed ?? 'normal';
    this.setSpeed(isFrozen ? 'paused' : before === 'paused' ? 'normal' : before);
  }

  /** Takes a picture of the park and saves it to the device. Nothing is sent anywhere. */
  async takePhoto(): Promise<void> {
    if (!this.#photographer) return;
    const { layout, live } = useGame.getState();
    try {
      const url = URL.createObjectURL(await this.#photographer());
      const file = pictureName('twistopia', layout?.name ?? '', String(live?.step ?? 0));
      saveToDevice(url, file);
      // The browser needs a moment to read it before it can go.
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      tell('Your picture is saved to your downloads.', 'news');
    } catch {
      tell('The picture could not be taken. Try again in a moment.');
    }
  }

  /** The place to photograph the Avatar from in this frame, if this is the moment for it. */
  takePortrait(): { readonly place: CameraPlace; keep(picture: Blob): void } | undefined {
    const wanted = this.#portrait;
    this.#portrait = undefined;
    if (!wanted) return undefined;
    const { place, ride } = wanted;
    return {
      place,
      keep: (picture) => {
        const number = String(++this.#portraits);
        addPicture(ride, picture, pictureName('twistopia', ride, number), `You on ${ride}`);
        if (!this.#watcher) showPictures();
      },
    };
  }
  #portraits = 0;

  /** Looks out for a good moment while the Avatar rides, and shows the pictures afterwards. */
  #watchRide(seconds: number): void {
    const { avatar, speed } = this.view?.snapshot ?? {};
    const { riding } = this;
    if (avatar?.status !== 'riding' || !riding) {
      if (this.#watcher) showPictures();
      this.#watcher = undefined;
      return;
    }
    if (!useSettings.getState().ridePictures || this.photo || speed === 'paused') return;
    const ride = avatar.attraction;
    if (this.#watcher?.ride !== ride) {
      clearPictures();
      this.#watcher = { ride, moments: new MomentWatcher() };
    }
    const object = this.object(ride);
    if (object && this.#watcher.moments.watch(riding, seconds)) {
      this.#portrait = { place: portraitOf(riding), ride: nameOf(object) };
    }
  }

  /** Counts the bumps while the Avatar drives a Dodgem, and keeps the best score afterwards. */
  #keepScore(): void {
    const { avatar } = this.view?.snapshot ?? {};
    const object = avatar?.status === 'riding' ? this.object(avatar.attraction) : undefined;
    if (avatar?.status !== 'riding' || object?.kind !== 'ride' || object.definition !== 'dodgems') {
      if (!this.#bumps) return;
      const { score } = this.#bumps;
      this.#bumps = undefined;
      useGame.setState({ bumps: undefined });
      const isBest = useScores.getState().finish('dodgems', score);
      tell(
        `You scored ${score} on the Dodgems.${isBest ? ' That is your best so far!' : ''}`,
        'news',
      );
      return;
    }
    this.#bumps ??= new BumpScore();
    const definition = rideDefinition(object.definition);
    const cars = this.view?.steered(object.id).cars;
    if (definition.engine !== 'driving' || !cars) return;
    const { car } = definition.motion;
    const bump = this.#bumps.watch(
      Math.floor(avatar.seat / car.seats.length),
      cars,
      { half: (car.length - car.width) / 2, radius: car.width / 2 },
      useSettings.getState().gentleGames,
    );
    const { score, hits } = this.#bumps;
    if (bump || !useGame.getState().bumps) useGame.setState({ bumps: { score, hits } });
  }
  #bumps: BumpScore | undefined;

  #aimPhoto(photo: PhotoCamera, seconds: number, isListening: boolean): CameraPlace {
    const held = isListening ? this.controls.actions('build') : NO_KEYS;
    const isHeld = (action: Action) => (held.has(action) ? 1 : 0);
    if (isListening) {
      const [across, down] = [
        isHeld('cursorRight') - isHeld('cursorLeft'),
        isHeld('cursorDown') - isHeld('cursorUp'),
      ];
      if (across || down) {
        this.controls.turn(across * PHOTO_TURNING * seconds, down * PHOTO_TURNING * seconds);
      }
      this.controls.advance(seconds);
      photo.zoom(1 + (isHeld('zoomOut') - isHeld('zoomIn')) * PHOTO_ZOOMING * seconds);
      const { walk } = sticks;
      photo.advance(
        {
          forward: isHeld('forward') - isHeld('back') - walk.y - thumb.walk.y,
          right: isHeld('right') - isHeld('left') + walk.x + thumb.walk.x,
          up:
            Math.max(isHeld('turnRight'), isHeld('higher')) -
            Math.max(isHeld('turnLeft'), isHeld('lower')) +
            thumb.up,
        },
        this.controls.look,
        seconds,
        this.#isBuried,
      );
    }
    return {
      position: photo.position.clone(),
      rotation: photo.rotation(this.controls.look),
      fieldOfView: photo.fieldOfView,
    };
  }

  /** Swaps between build and explore view. The park carries on exactly as it was. */
  switchView(): void {
    this.endPhoto();
    const { view } = useGame.getState();
    this.controls.releaseMouse();
    this.controls.letGo();
    this.#flight = this.#lastCamera && { from: this.#lastCamera, seconds: 0 };
    if (view === 'explore') {
      useGame.setState({ view: 'build', nearby: undefined });
      this.build.refresh();
      return;
    }
    const { avatar } = this.view?.snapshot ?? {};
    if (avatar?.status === 'walking' || !avatar) this.#standSafely();
    if (!this.#hasEnteredExplore) {
      this.#hasEnteredExplore = true;
      this.controls.look = { yaw: this.avatar.facing, pitch: DOWNWARD };
    }
    useGame.setState({ view: 'explore', tool: { kind: 'select' }, editing: undefined });
  }

  /** True if there is room for the Avatar to stand at a point. */
  canStandAt({ x, z }: { x: number; z: number }): boolean {
    const park = this.#walkable;
    return park !== undefined && park.isSafe({ x, z, y: park.heightAt(x, z) });
  }

  /** Puts the Avatar at a point, which is where explore mode will start. The view stays. */
  startAt(place: { x: number; z: number }): void {
    const { facing } = this.avatar;
    const { status } = useGame.getState().live?.avatar ?? { status: 'walking' };
    if (status === 'walking') this.#stand(place, facing);
    else {
      this.#destination = { place, facing };
      void this.send({ type: status === 'riding' ? 'skipRide' : 'leaveQueue' });
    }
    tell('You will start exploring here.', 'news');
  }

  /** Puts the Avatar beside something and goes to explore view. */
  visit(id: number): void {
    const object = this.object(id);
    if (!object || !this.#park) return;
    const attraction = this.#park.attraction(id);
    const target =
      (isAttraction(object)
        ? doorwaysOf(object)?.entrance.gate
        : object.kind === 'stall'
          ? counterOf(object).gate
          : undefined) ?? middleOf(object);
    // A Ride is joined where its queue line meets the path.
    const place: { x: number; z: number } =
      attraction?.entry !== undefined
        ? this.#park.middleOf(attraction.entry)
        : (this.#walkable?.safePlace(target) ?? target);
    const ahead = attraction?.entry === undefined ? target : pointOnLine(attraction.line, Infinity);
    const facing = Math.atan2(place.x - ahead.x, place.z - ahead.z);
    // The view is a moment behind. An Avatar that has just got off a Ride is walking already.
    const { status } = useGame.getState().live?.avatar ?? { status: 'walking' };
    if (status === 'walking') this.#stand(place, facing);
    else {
      this.#destination = { place, facing };
      void this.send({ type: status === 'riding' ? 'skipRide' : 'leaveQueue' });
    }
    this.#hasEnteredExplore = true;
    if (useGame.getState().view === 'build') this.switchView();
  }

  /** Uses whatever the Avatar is beside, or leaves the queue. */
  use(): void {
    const { nearby, seat, live } = useGame.getState();
    const avatar = live?.avatar;
    if (avatar?.status === 'queueing') {
      this.#leaving = avatar.attraction;
      void this.send({ type: 'leaveQueue' });
    } else if (nearby?.game && avatar?.status === 'walking') {
      this.controls.releaseMouse();
      this.controls.letGo();
      useGame.setState({ dialog: 'game', playing: { id: nearby.id, game: nearby.game } });
    } else if (nearby && avatar?.status === 'walking') {
      void this.send(
        nearby.kind === 'stall'
          ? { type: 'takeItem', id: nearby.id }
          : { type: 'joinQueue', id: nearby.id, seat },
      );
    }
  }

  /** Eats or drinks a little of whatever is in the Avatar's hand. */
  takeBite(): void {
    const { avatar, avatarItems } = this.view?.snapshot ?? {};
    if (!avatarItems?.hand || avatar?.status === 'riding') return;
    // A held key must not empty the plate in one go.
    if (this.#seconds - this.#bittenAt < BITE_SECONDS) return;
    this.#bittenAt = this.#seconds;
    void this.send({ type: 'takeBite' });
  }

  /** How far the food is on its way to the Avatar's mouth, from 0 to 1. */
  get bite(): number {
    const share = (this.#seconds - this.#bittenAt) / BITE_SECONDS;
    return share < 1 ? Math.sin(share * Math.PI) : 0;
  }

  /** Throws one thing away, or the newest if no place is given. */
  discard(place?: Place): void {
    const { avatar, avatarItems = {} } = this.view?.snapshot ?? {};
    const which = place ?? (Object.keys(avatarItems).at(-1) as Place | undefined);
    if (which && avatar?.status !== 'riding') void this.send({ type: 'discardItem', place: which });
  }

  skipRide(): void {
    // The buttons follow the newest snapshot, and what is drawn is a moment behind it.
    if (useGame.getState().live?.avatar.status === 'riding') void this.send({ type: 'skipRide' });
  }

  changeCamera(): void {
    const { rideCamera: mode } = useGame.getState();
    useGame.setState({ rideCamera: mode === 'first-person' ? 'third-person' : 'first-person' });
  }

  changeSeat(): void {
    useGame.setState({ seat: useGame.getState().seat === 'front' ? 'back' : 'front' });
  }

  /** Moves everything on by one drawn frame, and returns where the camera is. */
  advance(frameSeconds: number): CameraPlace {
    this.#seconds += frameSeconds;
    this.view = this.#client.playback.advance(frameSeconds);
    const { view, dialog } = useGame.getState();
    const settings = useSettings.getState();
    const comfort = {
      reducedShake: isShakeReduced(settings),
      reducedMotion: isMotionReduced(settings),
    };
    const isWalking = view === 'explore' && !dialog && !this.photo;
    if (isWalking) this.controls.advance(frameSeconds);
    this.#moveAvatar(isWalking ? frameSeconds : 0);
    this.#watchRide(frameSeconds);
    this.#keepScore();
    if (this.photo) {
      this.#lastCamera = this.#aimPhoto(this.photo, frameSeconds, !dialog);
      return this.#lastCamera;
    }

    let place: CameraPlace;
    if (view === 'build') {
      const held = dialog ? NO_KEYS : this.controls.actions('build');
      this.build.advance(frameSeconds, held, comfort.reducedMotion);
      const { yaw, tilt } = this.build.camera.now;
      place = {
        position: new Vector3().copy(this.build.camera.position),
        rotation: new Quaternion().setFromEuler(new Euler(-tilt, yaw, 0, 'YXZ')),
        fieldOfView: FIELD_OF_VIEW,
      };
    } else if (this.riding) {
      const { avatar } = this.view?.snapshot ?? {};
      const id = avatar?.status === 'riding' ? avatar.attraction : -1;
      const object = this.object(id);
      const speed = object?.kind === 'coaster' ? (this.view?.train(id, 1e9)?.speed ?? 0) : 0;
      place = rideCamera(
        useGame.getState().rideCamera,
        this.riding,
        this.controls.look,
        speed,
        this.#seconds,
        comfort,
        object?.kind === 'ride'
          ? wallsAround(object)
          : object?.kind === 'coaster'
            ? enclosuresOf(object)
            : [],
        this.#isBuried,
        object ? this.#chaseFor(object, this.riding.position) : undefined,
      );
    } else {
      const { x, y, z } = this.avatar;
      const { look } = this.controls;
      const inside = this.#exploring?.place;
      const near = (inside ?? this.#walkable)?.colliders.filter((collider) =>
        collider.shape === 'box'
          ? Math.abs((collider.min.x + collider.max.x) / 2 - x) < 12 &&
            Math.abs((collider.min.z + collider.max.z) / 2 - z) < 12
          : Math.hypot(collider.x - x, collider.z - z) < 9,
      );
      const pivot = { x, y: y + SHOULDER_HEIGHT, z };
      // Rooms are small, so the camera stays close, or sees through the Avatar's own eyes.
      const isOwnEyes = inside && useGame.getState().rideCamera === 'first-person';
      const behind = inside ? (isOwnEyes ? 0 : FOLLOW_INDOORS) : FOLLOW_DISTANCE;
      place = {
        position: new Vector3().copy(
          placeBehind(pivot, look, behind, near ?? [], inside ? NOT_BURIED : this.#isBuried),
        ),
        rotation: new Quaternion().setFromEuler(new Euler(look.pitch, look.yaw, 0, 'YXZ')),
        fieldOfView: FIELD_OF_VIEW,
      };
    }
    this.#lastCamera = this.#fly(place, frameSeconds, comfort.reducedMotion);
    if (this.#wantsPhoto) this.beginPhoto();
    return this.#lastCamera;
  }

  /** Follows closely in a building, and moves in towards a rider who is about to go into one. */
  #chaseFor(object: PlacedObject, rider: Vector): number {
    if (object.kind !== 'ride') return CHASE_DISTANCE;
    const { interior, size, follow = CHASE_DISTANCE } = rideDefinition(object.definition);
    if (!interior) return follow;
    const [from, to] = [interior.from, interior.to].map(([x, y, z]) =>
      toPark(object, size, { x, y, z }),
    ) as [Vector, Vector];
    const away = (axis: 'x' | 'z') =>
      Math.max(
        0,
        Math.min(from[axis], to[axis]) - rider[axis],
        rider[axis] - Math.max(from[axis], to[axis]),
      );
    return Math.min(follow, FOLLOW_INDOORS + Math.hypot(away('x'), away('z')));
  }

  readonly #isBuried: Buried = (point, margin) =>
    this.#park ? this.#park.ground.isBuried(point, margin) : point.y < margin;

  /** Glides from the last view to the new one, so the Player never loses their place. */
  #fly(to: CameraPlace, seconds: number, isInstant: boolean): CameraPlace {
    const flight = this.#flight;
    if (!flight || isInstant) {
      this.#flight = undefined;
      return to;
    }
    flight.seconds += seconds;
    const t = Math.min(1, flight.seconds / FLIGHT_SECONDS);
    if (t === 1) this.#flight = undefined;
    const share = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    return {
      position: flight.from.position.clone().lerp(to.position, share),
      rotation: flight.from.rotation.clone().slerp(to.rotation, share),
      fieldOfView: flight.from.fieldOfView + (to.fieldOfView - flight.from.fieldOfView) * share,
    };
  }

  #moveAvatar(frameSeconds: number): void {
    const { view } = this;
    if (!view) return;
    const { avatar, attractions } = view.snapshot;
    this.riding = undefined;
    if (avatar.status === 'riding') {
      const object = this.object(avatar.attraction);
      const inside = object?.kind === 'ride' ? insideRide(object) : undefined;
      if (inside) {
        // The view is a moment behind. An Avatar that has just left is outside already.
        if (useGame.getState().live?.avatar.status !== 'riding') this.#exploring = undefined;
        else this.#exploreInside(avatar.attraction, inside, frameSeconds);
        return;
      }
      if (object?.kind === 'ride') this.#steer(object, frameSeconds > 0);
      const rider = attractions
        .find(({ id }) => id === avatar.attraction)
        ?.riders.find(({ who }) => who === 0);
      this.riding = object && seatInView(view, object, avatar.seat, rider?.since ?? view.step);
      return;
    }
    this.#exploring = undefined;
    if (avatar.status === 'queueing') {
      const line = this.#park?.attraction(avatar.attraction)?.line;
      if (!line || view.avatarQueue === undefined) return;
      const end = pointOnLine(line, line.length);
      const before = pointOnLine(line, line.length - 0.5);
      // A full line carries on behind its last place, out onto the path.
      const over = Math.max(0, view.avatarQueue - line.length) / 0.5;
      const on = pointOnLine(line, view.avatarQueue);
      const at = {
        ...on,
        x: on.x + (end.x - before.x) * over,
        z: on.z + (end.z - before.z) * over,
      };
      const ahead = pointOnLine(line, Math.max(0, view.avatarQueue - 0.4));
      const behind = pointOnLine(line, view.avatarQueue + 0.4);
      const moved = Math.hypot(at.x - this.avatar.x, at.z - this.avatar.z);
      const way = Math.atan2(behind.x - ahead.x, behind.z - ahead.z);
      this.avatar = {
        ...at,
        facing: turnTowards(this.avatar.facing, way, Math.max(frameSeconds, 1 / 60)),
        walked: this.avatar.walked + (moved < 0.5 ? moved : 0),
      };
      return;
    }
    const park = this.#walkable;
    if (!park || frameSeconds === 0) return;
    this.#walk(park, frameSeconds);
    this.#lookAround();
  }

  #walk(park: Park & { heightAt: NonNullable<Park['heightAt']> }, frameSeconds: number): void {
    const input = this.controls.walking;
    const { yaw } = this.controls.look;
    const { x, y, z, facing, walked } = this.avatar;
    const next = walk(this.avatar, input, yaw, frameSeconds, park);
    const direction = walkDirection(input, yaw);
    const moved = Math.hypot(next.x - x, next.z - z);
    this.avatar = {
      ...next,
      y: approach(y, park.heightAt(next.x, next.z, next.y), frameSeconds),
      facing: direction
        ? turnTowards(facing, Math.atan2(-direction.x, -direction.z), frameSeconds)
        : facing,
      walked: walked + moved,
    };
  }

  /** Walks round inside a Ride. Reaching the way out leaves it, as skipping it does. */
  #exploreInside(id: number, place: InsideRide, frameSeconds: number): void {
    if (this.#exploring?.id !== id) {
      const { start, facing } = place;
      this.avatar = { ...start, facing, walked: this.avatar.walked };
      this.controls.look = { yaw: facing, pitch: 0 };
      this.#exploring = { id, place };
    }
    if (frameSeconds === 0) return;
    // Moving floors carry the Avatar up and down, unless the Player wants less motion.
    const clock = isMotionReduced(useSettings.getState()) ? undefined : this.view?.rideSeconds(id);
    const now = {
      ...place,
      heightAt: (x: number, z: number, from?: number) => place.heightAt(x, z, from, clock),
    };
    if (this.controls.walking.forward === 0 && this.controls.walking.right === 0) {
      const { x, y, z } = this.avatar;
      this.avatar = { ...this.avatar, y: approach(y, now.heightAt(x, z, y), frameSeconds) };
    }
    this.#walk(now, frameSeconds);
    const { out } = place;
    if (Math.hypot(this.avatar.x - out.x, this.avatar.z - out.z) < out.within) this.skipRide();
  }

  /** Passes on the movement keys to a Ride that can be steered. */
  #steer(object: PlacedRide, isListening: boolean): void {
    const { lever, drive } = motionFor(object);
    if (!lever && !drive) return;
    const { walking } = this.controls;
    // A Ride has no use for half measures, and each change is a message to the Worker.
    const sign = (value: number) => (Math.abs(value) < 0.5 ? 0 : Math.sign(value));
    const forward = isListening ? sign(walking.forward) : 0;
    const right = isListening ? sign(walking.right) : 0;
    if (forward === this.#steering.ahead && right === this.#steering.right) return;
    this.#steering = { right, ahead: forward };
    void this.#client.send({ type: 'steerRide', right, ahead: forward });
  }

  /** Works out what the Avatar can use from where it stands. */
  #lookAround(): void {
    const { x, z } = this.avatar;
    let best: Nearby | undefined;
    let least = REACH;
    for (const object of this.layout?.objects ?? []) {
      let distance = Infinity;
      if (isAttraction(object)) {
        // Anywhere beside the queue line will do.
        const line = this.#park?.attraction(object.id)?.line;
        for (let metres = 0; line && metres <= line.length; metres += 1.5) {
          const point = pointOnLine(line, metres);
          distance = Math.min(distance, Math.hypot(point.x - x, point.z - z));
        }
      } else if (object.kind === 'stall') {
        const { gate } = counterOf(object);
        distance = Math.hypot(gate.x - x, gate.z - z);
      }
      if (distance >= least) continue;
      least = distance;
      best = isAttraction(object)
        ? {
            kind: 'attraction',
            id: object.id,
            name: nameOf(object),
            open: object.open,
            broken: this.#isBroken(object.id),
            hasEnds: endSeat(object, 'front') !== undefined,
          }
        : object.kind === 'stall'
          ? {
              kind: 'stall',
              id: object.id,
              name: nameOf(object),
              open: object.open,
              product: productOf(object.definition),
              game: gameAt(object.definition),
            }
          : undefined;
    }
    const before = useGame.getState().nearby;
    if (
      before?.id !== best?.id ||
      before?.open !== best?.open ||
      before?.broken !== best?.broken ||
      before?.name !== best?.name
    ) {
      useGame.setState({ nearby: best });
    }
  }

  #isBroken(id: number): boolean {
    const now = this.view?.snapshot.attractions.find((each) => each.id === id);
    return now?.phase === 'broken';
  }

  #stand({ x, z }: { x: number; z: number }, facing: number): void {
    this.avatar = {
      x,
      y: this.#walkable?.heightAt(x, z) ?? 0,
      z,
      facing,
      walked: this.avatar.walked,
    };
    this.controls.look = { yaw: facing, pitch: DOWNWARD };
  }

  /** Leaves the Avatar where it is, unless something has been built there. */
  #standSafely(): void {
    const { avatar } = this;
    const park = this.#walkable;
    if (!park) return;
    const level = park.heightAt(avatar.x, avatar.z, avatar.y);
    if (park.isSafe(avatar)) this.avatar = { ...avatar, y: level };
    else this.#stand(park.safePlace(avatar), avatar.facing);
  }

  #key(event: KeyboardEvent): boolean {
    const { code } = event;
    const { view, dialog } = useGame.getState();
    if (dialog) return false;
    if (this.photo) return this.#photoKey(code);
    const isBuilding = view === 'build';
    if (event.ctrlKey || event.metaKey) {
      return isBuilding && this.build.shortcut(code, event.shiftKey);
    }
    if (code === 'Escape' && isBuilding) {
      this.build.cancel();
      return true;
    }
    const action = actionForKey(code, view, useSettings.getState().keys);
    return action !== undefined && this.act(action, event.shiftKey);
  }

  /** Does what a key or a gamepad button asks for. Returns true if it meant something. */
  act(action: Action, isShifted = false): boolean {
    const { view, dialog, live } = useGame.getState();
    if (dialog) return false;
    if (this.photo) return this.#photoAct(action);
    switch (action) {
      case 'photo':
        this.beginPhoto();
        return true;
      case 'switchView':
        this.switchView();
        return true;
      case 'pause':
        this.setSpeed(live?.speed === 'paused' ? 'normal' : 'paused');
        return true;
      case 'normal':
      case 'fast':
        this.setSpeed(action);
        return true;
      case 'veryFast':
        this.setSpeed('very fast');
        return true;
      case 'settings':
      case 'report':
        this.controls.releaseMouse();
        useGame.setState({ dialog: action });
        return true;
      // These work for as long as they are held.
      case 'forward':
      case 'back':
      case 'left':
      case 'right':
        return true;
    }
    return view === 'build' ? this.build.key(action, isShifted) : this.#explore(action);
  }

  #photoKey(code: string): boolean {
    if (code === 'Escape') {
      this.endPhoto();
      return true;
    }
    const action = actionForKey(code, 'build', useSettings.getState().keys);
    return action !== undefined && this.#photoAct(action);
  }

  /** Taking a picture and leaving use the buttons that mean yes and no on a gamepad. */
  #photoAct(action: Action): boolean {
    if (action === 'photo' || action === 'skip') this.endPhoto();
    else if (action === 'act' || action === 'use') void this.takePhoto();
    else if (action === 'pause') this.freeze(useGame.getState().live?.speed !== 'paused');
    else if (action === 'switchView') this.switchView();
    // Everything that moves the camera works for as long as it is held.
    return true;
  }

  #explore(action: Action): boolean {
    if (action === 'use') this.use();
    else if (action === 'skip') this.skipRide();
    else if (action === 'camera') this.changeCamera();
    else if (action === 'seat') this.changeSeat();
    else if (action === 'bite') this.takeBite();
    else if (action === 'discard') this.discard();
    else return false;
    return true;
  }

  #receiveLayout(fresh: LayoutSnapshot): void {
    const before = this.layout;
    // Parts that have not changed stay the same objects, so nothing is worked out twice.
    const known = new Map(before?.objects.map((object) => [object.id, object]));
    const objects = fresh.objects.map((object) => {
      const old = known.get(object.id);
      if (!old) return object;
      if (JSON.stringify(old) === JSON.stringify(object)) return old;
      return old.kind === 'coaster' &&
        object.kind === 'coaster' &&
        JSON.stringify(old.pieces) === JSON.stringify(object.pieces)
        ? { ...object, pieces: old.pieces }
        : object;
    });
    const isSamePath =
      before !== undefined && JSON.stringify(before.paths) === JSON.stringify(fresh.paths);
    const isSameLand =
      before !== undefined && JSON.stringify(before.land) === JSON.stringify(fresh.land);
    const isSameZones =
      before !== undefined && JSON.stringify(before.zones) === JSON.stringify(fresh.zones);
    const layout = {
      ...fresh,
      objects,
      paths: isSamePath ? before.paths : fresh.paths,
      land: isSameLand ? before.land : fresh.land,
      zones: isSameZones ? before.zones : fresh.zones,
    };
    this.layout = layout;
    this.#park = new ParkLayout(layout);
    if (this.#walkableVersion !== layout.version) {
      this.#walkableVersion = layout.version;
      this.#walkable = new Walkable(this.#park, layout.objects);
      if (before) this.#standSafely();
    }

    const state = useGame.getState();
    const isThere = (id: number | undefined) =>
      id !== undefined && objects.some((object) => object.id === id);
    let editing = isThere(state.editing) ? state.editing : undefined;
    const selected = selectedObject(state);
    if (selected !== undefined && !isThere(selected)) this.select(undefined);
    if (this.#selectNewest && before) {
      const newest = objects.find(({ id }) => !known.has(id));
      if (newest) {
        this.#selectNewest = false;
        this.select({ kind: 'object', id: newest.id });
        if (newest.kind === 'coaster' && !newest.pieces.some(({ kind }) => kind === 'close')) {
          editing = newest.id;
        }
      }
    }
    useGame.setState({ layout, editing });
    // Keep the end of the track in view while the Player builds it.
    const coaster = objects.find(({ id }) => id === editing);
    if (coaster?.kind !== 'coaster') return;
    const old = known.get(coaster.id);
    if (old?.kind !== 'coaster' || old.pieces.length !== coaster.pieces.length) {
      this.build.show(coaster.id, Infinity);
    }
  }

  #receive(snapshot: Snapshot): void {
    const { live } = useGame.getState();
    const before = live?.avatar;
    const { avatar } = snapshot;
    const isChange =
      !live ||
      before?.status !== avatar.status ||
      live.speed !== snapshot.speed ||
      live.open !== snapshot.open ||
      live.failed !== snapshot.failed ||
      live.watched?.id !== snapshot.watched?.id ||
      JSON.stringify(live.avatarItems) !== JSON.stringify(snapshot.avatarItems);
    if (before?.status !== avatar.status) {
      this.#steering = { right: 0, ahead: 0 };
      if (avatar.status === 'riding') this.controls.look = { yaw: 0, pitch: 0 };
      else if (avatar.status === 'walking' && before && before.status !== 'walking') {
        this.#getOff(before.attraction, before.status === 'riding');
      }
      if (avatar.status !== 'walking') useGame.setState({ nearby: undefined });
    }
    const now = performance.now();
    if (isChange || now - this.#lastUpdate >= 1000 / UPDATES_PER_SECOND) {
      this.#lastUpdate = now;
      useGame.setState({ live: snapshot });
    }
    this.#tellNews(snapshot);
    this.#dropSelection(snapshot);
    this.#readOut(snapshot, now);
  }

  /** Shows whatever has happened since the last snapshot. Old news in a loaded park stays quiet. */
  #tellNews({ news }: Snapshot): void {
    const before = this.#lastNews;
    this.#lastNews = news.at(-1)?.number ?? 0;
    if (before === undefined) return;
    for (const { number, kind, text } of news) {
      if (number > before) tell(text, kind === 'bad' ? 'problem' : 'news');
    }
  }

  /** Lets go of a Visitor who has gone home, or somebody who no longer works here. */
  #dropSelection({ staff, visitors }: Snapshot): void {
    const { selection } = useGame.getState();
    if (!selection || selection.kind === 'object') return;
    const { kind, id } = selection;
    let isHere = staff.some((member) => kind === 'staff' && member.id === id);
    for (let at = 0; kind === 'visitor' && !isHere && at < visitors.length; at += VISITOR_FIELDS) {
      isHere = visitors[at + VISITOR.id] === id;
    }
    if (!isHere) this.select(undefined);
  }

  /** Puts the Avatar at the exit, or on the nearest path if the Ride has gone. */
  #getOff(id: number, wasRiding: boolean): void {
    const isChoice = this.#leaving === id;
    this.#leaving = undefined;
    if (this.#destination) {
      this.riding = undefined;
      this.#stand(this.#destination.place, this.#destination.facing);
      this.#destination = undefined;
      return;
    }
    // Leaving a queue by choice means simply stepping out of it.
    if (!wasRiding && isChoice) {
      this.#standSafely();
      return;
    }
    const from = this.riding?.position ?? this.avatar;
    const attraction = this.#park?.attraction(id);
    const exit = attraction?.exit;
    const place =
      exit !== undefined && wasRiding && this.#park
        ? this.#park.middleOf(exit)
        : (this.#walkable?.safePlace(from) ?? from);
    const gate = attraction?.doorways?.exit.gate;
    this.riding = undefined;
    this.#stand(place, gate ? Math.atan2(gate.x - place.x, gate.z - place.z) : this.avatar.facing);
  }

  #readOut(snapshot: Snapshot, now: number): void {
    const { avatar } = snapshot;
    const train =
      avatar.status === 'riding'
        ? snapshot.attractions.find(({ id }) => id === avatar.attraction)?.train
        : undefined;
    const { readout } = useGame.getState();
    // A park saved during a ride has a snapshot before there is a first frame to show.
    const { view } = this;
    if (!train || !view || avatar.status !== 'riding') {
      if (readout) useGame.setState({ readout: undefined });
      return;
    }
    if (readout && now - this.#lastReadout < 1000 / READOUTS_PER_SECOND) return;
    this.#lastReadout = now;
    const object = this.object(avatar.attraction);
    const seat = object && seatInView(view, object, avatar.seat, 0);
    const seats = object?.kind === 'coaster' ? styleOf(object.style).seats.length : 1;
    const car = Math.floor(avatar.seat / seats);
    useGame.setState({
      readout: {
        kilometresPerHour: Math.round(Math.abs(train.speed) * 3.6),
        heightMetres: Math.round((seat?.position.y ?? 0) - 0.5),
        gForce: train.gForces[car]?.vertical ?? 1,
      },
    });
  }
}

const NO_KEYS: ReadonlySet<Action> = new Set();

const approach = (from: number, to: number, seconds: number) =>
  from + (to - from) * (1 - Math.exp(-18 * seconds));

function turnTowards(from: number, to: number, seconds: number): number {
  const difference = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + difference * (1 - Math.exp(-TURNING_PER_SECOND * seconds));
}
