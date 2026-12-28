import { useState } from 'react';
import type { ParkSession } from '../session/park-session.ts';
import {
  ALL_PLOTS,
  HOME_PLOTS,
  PLOT_TILES,
  plotBounds,
  plotName,
  plotPrice,
  plotProblem,
} from '../simulation/building/plots.ts';
import { TILE } from '../simulation/grid.ts';
import { formatMoney, moneyProblem } from '../simulation/money.ts';
import { tell, useGame } from '../stores/game.ts';
import { Modal } from './Modal.tsx';
import { Figure } from './fields.tsx';

/** A map of all the land there is, where the Player buys more of it. */
export function LandDialog({
  session,
  onClose,
}: {
  readonly session: ParkSession;
  readonly onClose: () => void;
}) {
  const plots = useGame((state) => state.layout?.plots ?? HOME_PLOTS);
  const live = useGame((state) => state.live);
  const [chosen, setChosen] = useState<number>();
  const price = plotPrice(plots);
  const problem = live && moneyProblem(live, price);
  const isAllOwned = plots.length === ALL_PLOTS.length;
  const buy = async (plot: number) => {
    if (!(await session.send({ type: 'buyPlot', plot }))) return;
    setChosen(undefined);
    const { minX, maxX, minZ, maxZ } = plotBounds(plot);
    session.build.camera.lookAt((minX + maxX) / 2, (minZ + maxZ) / 2);
    tell(`The land is yours: ${plotName(plot).toLowerCase()}.`, 'news');
  };
  return (
    <Modal
      title="Buy land"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={isAllOwned ? 'primary' : undefined} onClick={onClose}>
            Done
          </button>
          {!isAllOwned && (
            <button
              type="button"
              className="primary"
              disabled={chosen === undefined || problem !== undefined}
              onClick={() => chosen !== undefined && void buy(chosen)}
            >
              Buy for {formatMoney(price)}
            </button>
          )}
        </>
      }
    >
      <div className="two">
        <div>
          <p>
            {isAllOwned
              ? 'You own all the land there is.'
              : `Choose land next to your own. Each plot is ${PLOT_TILES * TILE} m wide and ${PLOT_TILES * TILE} m deep.`}
          </p>
          <dl className="figures">
            <Figure name="Plots you own" value={`${plots.length} of ${ALL_PLOTS.length}`} />
            {!isAllOwned && <Figure name="Price of the next plot" value={formatMoney(price)} />}
          </dl>
          {!isAllOwned && (
            <p data-testid="land-cost">
              {problem ??
                (chosen === undefined
                  ? 'Choose a plot on the map.'
                  : `${plotName(chosen)} costs ${formatMoney(price)}. Land cannot be sold again.`)}
            </p>
          )}
        </div>
        <div>
          {/* North is at the top, and the gate is at the bottom. */}
          <ul className="plots" aria-label="Map of the land">
            {ALL_PLOTS.map((plot) => {
              const isOwned = plots.includes(plot);
              const name = plotName(plot);
              return (
                <li key={plot}>
                  {isOwned ? (
                    <span className="plot owned">
                      <span className="visually-hidden">{name}: </span>Yours
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="plot"
                      disabled={plotProblem(plots, plot) !== undefined}
                      aria-pressed={plot === chosen}
                      onClick={() => setChosen(plot)}
                    >
                      <span className="visually-hidden">{name}: </span>
                      {plotProblem(plots, plot) ? 'Too far' : 'For sale'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="help plots-gate">↑ North. The gate is on the south side.</p>
        </div>
      </div>
    </Modal>
  );
}
