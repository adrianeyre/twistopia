import { useCallback, useEffect, useRef, useState } from 'react';
import { followGamepad } from '../input/pad.ts';
import { Scene } from '../rendering/Scene.tsx';
import { ParkSession } from '../session/park-session.ts';
import { useGuide } from '../stores/guide.ts';
import { useGame } from '../stores/game.ts';
import { followDeviceMotion, followTextSize } from '../stores/settings.ts';
import { followSound } from '../sound/follow.ts';
import { deletePark } from '../storage/parks.ts';
import { scenarioDefinition } from '../simulation/content/catalogue.ts';
import { startScenario } from '../ui/ChallengeDialogs.tsx';
import { GraphicsLost } from '../ui/GraphicsLost.tsx';
import { Hud } from '../ui/Hud.tsx';
import { TitleScreen } from '../ui/TitleScreen.tsx';
import type { Start } from '../worker/client.ts';
import { offerPhotographs } from './photographer.ts';

offerPhotographs();

export function App() {
  const [start, setStart] = useState<Start>();
  /** Counts visits, so that going back to an earlier save starts afresh. */
  const [visit, setVisit] = useState(0);
  const [problem, setProblem] = useState<string>();
  useEffect(() => followDeviceMotion(), []);
  useEffect(() => followTextSize(), []);
  useEffect(() => followGamepad(), []);
  useEffect(() => followSound(), []);
  const leave = useCallback((reason?: string) => {
    // A guide belongs to the park that it was begun in.
    if (useGuide.getState().at !== undefined) useGuide.setState({ at: undefined });
    setProblem(reason);
    setStart(undefined);
  }, []);
  const open = useCallback((next: Start) => {
    setProblem(undefined);
    setStart(next);
    setVisit((before) => before + 1);
  }, []);
  // The title screen has a footer, which belongs beside the main part of the page and not in it.
  return start ? (
    <main>
      <Game key={visit} start={start} onLeave={leave} onOpen={open} />
    </main>
  ) : (
    <TitleScreen problem={problem} onStart={open} />
  );
}

interface GameProps {
  readonly start: Start;
  readonly onLeave: (problem?: string) => void;
  readonly onOpen: (start: Start) => void;
}

/** One park, from opening it to going back to the title screen. */
function Game({ start, onLeave, onOpen }: GameProps) {
  const surface = useRef<HTMLDivElement>(null);
  const [session, setSession] = useState<ParkSession>();
  /** Counts canvases, because one that has lost the graphics card may never get it back. */
  const [canvas, setCanvas] = useState(0);
  const isBlind = useGame((state) => state.isBlind);
  const failed = useGame((state) => state.failed);
  const leave = useCallback(() => onLeave(), [onLeave]);

  useEffect(() => {
    if (!surface.current) return;
    const current = new ParkSession(surface.current, start);
    setSession(current);
    return () => current.dispose();
  }, [start]);
  useEffect(() => {
    if (failed !== undefined) onLeave(failed);
  }, [failed, onLeave]);

  return (
    <>
      <div ref={surface} className="view">
        {session && <Scene key={canvas} session={session} />}
      </div>
      {session && (
        <Hud
          session={session}
          park={start.id}
          onLeave={leave}
          onReturnTo={(from) => onOpen({ id: start.id, from })}
          onRestart={(scenario) => {
            // The old park goes first, with its earlier months, so that nothing of it is left.
            session.abandon();
            const again = () => onOpen(startScenario(scenarioDefinition(scenario), start.id));
            void deletePark(start.id).then(again, again);
          }}
        />
      )}
      {isBlind && <GraphicsLost onRedraw={() => setCanvas((before) => before + 1)} />}
    </>
  );
}
