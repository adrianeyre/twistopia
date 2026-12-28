import { useState } from 'react';
import type { CoasterDesign, PlacedCoaster } from '../simulation/building/objects.ts';
import { designFigures, designOf } from '../simulation/coaster/design.ts';
import { blueprint } from '../simulation/content/catalogue.ts';
import { formatMoney } from '../simulation/money.ts';
import type { SavedBlueprint } from '../storage/blueprints.ts';
import { changeBlueprintName, dropBlueprint, keepBlueprint } from '../stores/blueprints.ts';
import { tell } from '../stores/game.ts';
import { Modal } from './Modal.tsx';
import { TrackPicture } from './TrackPicture.tsx';
import { Figure } from './fields.tsx';

export const sizeText = ({ wide, deep }: { readonly wide: number; readonly deep: number }) =>
  `${wide} × ${deep} tiles`;

function NameField({
  name,
  onChange,
}: {
  readonly name: string;
  readonly onChange: (name: string) => void;
}) {
  return (
    <div className="stack">
      <label>
        Blueprint name
        <input
          maxLength={40}
          required
          value={name}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      </label>
    </div>
  );
}

function NameButtons({
  action,
  onClose,
}: {
  readonly action: string;
  readonly onClose: () => void;
}) {
  return (
    <>
      <button type="button" onClick={onClose}>
        Cancel
      </button>
      <button type="submit" className="primary">
        {action}
      </button>
    </>
  );
}

function DesignSummary({ design }: { readonly design: CoasterDesign }) {
  const figures = designFigures(design);
  return (
    <dl className="figures">
      <Figure name="Price" value={formatMoney(figures.cost)} />
      <Figure name="Size" value={sizeText(figures)} />
      <Figure name="Height" value={`${Math.round(figures.height)} m`} />
    </dl>
  );
}

/** Saves a copy of a Coaster that has been built. */
export function SaveBlueprintDialog({
  coaster,
  onClose,
}: {
  readonly coaster: PlacedCoaster;
  readonly onClose: () => void;
}) {
  // The copy is made when the dialog opens, so it is what the picture shows.
  const [design] = useState(() => designOf(coaster));
  const [name, setName] = useState(design.name);
  const save = async () => {
    if (!(await keepBlueprint({ ...design, name }))) return;
    tell(`${name.trim()} is saved. Find it under Coasters in every park.`, 'news');
    onClose();
  };
  return (
    <Modal
      title="Save as a Blueprint"
      onClose={onClose}
      onSubmit={() => void save()}
      footer={<NameButtons action="Save Blueprint" onClose={onClose} />}
    >
      <div className="two">
        <TrackPicture design={design} colour={blueprint(design.theme).colour} />
        <div className="stack">
          <NameField name={name} onChange={setName} />
          <DesignSummary design={design} />
          <p className="help">
            Later changes to this Coaster will not change the Blueprint, and the other way round.
          </p>
        </div>
      </div>
    </Modal>
  );
}

export function RenameBlueprintDialog({
  blueprint,
  onClose,
}: {
  readonly blueprint: SavedBlueprint;
  readonly onClose: () => void;
}) {
  const { name } = blueprint.design;
  const [next, setNext] = useState(name);
  const rename = async () => {
    if (await changeBlueprintName(blueprint, next)) onClose();
  };
  return (
    <Modal
      title={`Rename ${name}`}
      onClose={onClose}
      onSubmit={() => void rename()}
      footer={<NameButtons action="Rename" onClose={onClose} />}
    >
      <NameField name={next} onChange={setNext} />
    </Modal>
  );
}

export function DeleteBlueprintDialog({
  blueprint,
  onClose,
}: {
  readonly blueprint: SavedBlueprint;
  readonly onClose: () => void;
}) {
  const remove = async () => {
    if (await dropBlueprint(blueprint)) onClose();
  };
  return (
    <Modal
      title={`Delete ${blueprint.design.name}?`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="danger" onClick={() => void remove()}>
            Delete Blueprint
          </button>
          <button type="button" className="primary" onClick={onClose}>
            Keep it
          </button>
        </>
      }
    >
      <p>
        The Blueprint will be gone for good. Coasters that were built from it stay where they are.
      </p>
    </Modal>
  );
}
