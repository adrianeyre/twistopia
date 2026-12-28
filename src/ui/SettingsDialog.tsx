import type { ParkSession } from '../session/park-session.ts';
import { useGame } from '../stores/game.ts';
import { useGuide } from '../stores/guide.ts';
import { GRAPHICS_PLANS, graphicsOf } from '../stores/graphics.ts';
import {
  ACCENTS,
  APPEARANCES,
  GRAPHICS,
  TEXT_SIZES,
  isMotionReduced,
  isShakeReduced,
  useSettings,
} from '../stores/settings.ts';
import { ControlSettings } from './ControlSettings.tsx';
import { Choice, Slider } from './fields.tsx';
import { Keys } from './Keys.tsx';
import { Done, Modal } from './Modal.tsx';

interface SettingsDialogProps {
  /** Left out on the title screen. */
  readonly session?: ParkSession;
  readonly onClose: () => void;
}

export function SettingsDialog({ session, onClose }: SettingsDialogProps) {
  const isRiding = useGame((state) => state.live?.avatar.status === 'riding');
  const reducedShake = useSettings(isShakeReduced);
  const reducedMotion = useSettings(isMotionReduced);
  const textSize = useSettings((state) => state.textSize);
  const {
    deviceReducesMotion,
    remindToExport,
    ridePictures,
    gentleGames,
    setReducedShake,
    setReducedMotion,
    change,
  } = useSettings();

  return (
    <Modal title="Settings" onClose={onClose} footer={<Done onClose={onClose} />}>
      <div className="columns">
        <fieldset>
          <legend>Comfort</legend>
          <Option
            label="Reduce camera shake"
            help="Softens the rattle of a fast ride."
            checked={reducedShake}
            onChange={setReducedShake}
          />
          <Option
            label="Reduce camera motion"
            help="Keeps the horizon steadier on slopes and curves, with no shake and no change to the field of view."
            checked={reducedMotion}
            onChange={setReducedMotion}
          />
          <Option
            label="Gentle games"
            help="Mini-games have no clock, slower targets and nothing to lose."
            checked={gentleGames}
            onChange={(value) => change({ gentleGames: value })}
          />
          <Choice label="Text size">
            {TEXT_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={textSize === size}
                onClick={() => change({ textSize: size })}
              >
                {size}%
              </button>
            ))}
          </Choice>
          {deviceReducesMotion && (
            <p className="help">Your device asks for reduced motion, so these start switched on.</p>
          )}
        </fieldset>
        <AppearanceSettings />
        <SoundSettings />
        <fieldset>
          <legend>Pictures</legend>
          <Option
            label="Take pictures on Rides"
            help="Offers you pictures of your ride when it ends. They stay on this device."
            checked={ridePictures}
            onChange={(value) => change({ ridePictures: value })}
          />
        </fieldset>
        <GraphicsSettings />
        {session && (
          <fieldset>
            <legend>Ride</legend>
            <button
              type="button"
              disabled={!isRiding}
              onClick={() => {
                session.skipRide();
                onClose();
              }}
            >
              Skip ride
            </button>
            <p className="help">
              Takes you straight to the exit, at any point in a ride. You can also press{' '}
              <Keys of="skip" /> while riding.
            </p>
          </fieldset>
        )}
        {session && (
          <fieldset>
            <legend>Guide</legend>
            <button
              type="button"
              onClick={() => {
                useGuide.getState().begin();
                onClose();
              }}
            >
              Start the guide
            </button>
            <p className="help">
              Shows you how to build, open and ride, one step at a time. It works in any park.
            </p>
          </fieldset>
        )}
        <fieldset>
          <legend>Your parks</legend>
          <Option
            label="Remind me to export"
            help="Asks from time to time on the title screen, because clearing the browser's data deletes your parks."
            checked={remindToExport}
            onChange={(value) => change({ remindToExport: value })}
          />
        </fieldset>
      </div>
      <fieldset>
        <legend>Controls</legend>
        <ControlSettings />
      </fieldset>
    </Modal>
  );
}

const APPEARANCE_NAMES = { system: 'System', light: 'Light', dark: 'Dark' } as const;
const ACCENT_NAMES = {
  teal: 'Teal',
  blue: 'Blue',
  purple: 'Purple',
  pink: 'Pink',
  orange: 'Orange',
  green: 'Green',
} as const;

function AppearanceSettings() {
  const { appearance, accent, change } = useSettings();
  return (
    <fieldset>
      <legend>Appearance</legend>
      <Choice label="Mode">
        {APPEARANCES.map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={appearance === each}
            onClick={() => change({ appearance: each })}
          >
            {APPEARANCE_NAMES[each]}
          </button>
        ))}
      </Choice>
      <p className="help">System follows your device. The park keeps its own day and night.</p>
      <Choice label="Theme colour">
        {ACCENTS.map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={accent === each}
            onClick={() => change({ accent: each })}
          >
            <span className="swatch" data-accent={each} aria-hidden="true" /> {ACCENT_NAMES[each]}
          </button>
        ))}
      </Choice>
    </fieldset>
  );
}

const percent = (share: number) => (share === 0 ? 'Off' : `${Math.round(share * 100)}%`);

function SoundSettings() {
  const { masterVolume, musicVolume, effectsVolume, subtitles, change } = useSettings();
  const volume = (label: string, value: number, onChange: (value: number) => void) => (
    <Slider
      label={label}
      text={percent(value)}
      value={value}
      min={0}
      max={1}
      step={0.05}
      onChange={onChange}
    />
  );
  return (
    <fieldset>
      <legend>Sound</legend>
      {volume('Volume of everything', masterVolume, (value) => change({ masterVolume: value }))}
      {volume('Music', musicVolume, (value) => change({ musicVolume: value }))}
      {volume('Effects', effectsVolume, (value) => change({ effectsVolume: value }))}
      <Option
        label="Subtitles for sounds"
        help="Writes important sounds on the screen, such as a Ride that breaks down."
        checked={subtitles}
        onChange={(value) => change({ subtitles: value })}
      />
    </fieldset>
  );
}

function GraphicsSettings() {
  const now = useSettings(graphicsOf);
  const change = useSettings((state) => state.change);
  return (
    <fieldset>
      <legend>Graphics</legend>
      <Choice label="Quality">
        {GRAPHICS.map((graphics) => (
          <button
            key={graphics}
            type="button"
            aria-pressed={now === graphics}
            onClick={() => change({ graphics })}
          >
            {GRAPHICS_PLANS[graphics].name}
          </button>
        ))}
      </Choice>
      <p className="help">{GRAPHICS_PLANS[now].help}</p>
    </fieldset>
  );
}

interface OptionProps {
  readonly label: string;
  readonly help: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}

function Option({ label, help, checked, onChange }: OptionProps) {
  const id = label.toLowerCase().replaceAll(' ', '-');
  return (
    <div className="option">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        aria-describedby={`${id}-help`}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <label htmlFor={id}>{label}</label>
      <p id={`${id}-help`} className="help">
        {help}
      </p>
    </div>
  );
}
