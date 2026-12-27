import { useGame } from '../stores/game.ts';
import { Modal } from './Modal.tsx';

/** Shown while the browser has taken the graphics card away. The park itself is not touched. */
export function GraphicsLost({ onRedraw }: { readonly onRedraw: () => void }) {
  const problem = useGame((state) => state.saved?.problem);
  return (
    <Modal title="The 3D view has stopped" onClose={onRedraw}>
      <p role="alert">
        The browser took the graphics card away for a moment. Your park is safe: the game is paused
        {problem ? '.' : ', and the park has been saved.'}
      </p>
      {problem && <p className="warning">{problem}</p>}
      <p>The view often comes back by itself. If it does not, draw it again.</p>
      <button type="button" className="primary" onClick={onRedraw}>
        Draw the park again
      </button>
    </Modal>
  );
}
