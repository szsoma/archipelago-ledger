import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { GameController } from './game/game-controller';
import { GameProvider, useGame } from './game/game-context';
import { createBrowserSimulationClient } from './game/simulation-client';
import { createGameDatabase } from './persistence/database';
import { SaveRepository } from './persistence/save-repository';
import './styles/tokens.css';
import './styles/app.css';
import './pwa';

const database = createGameDatabase();
const controller = new GameController(
  createBrowserSimulationClient(),
  new SaveRepository(database),
);
window.addEventListener('pagehide', () => controller.destroy(), {
  once: true,
});
if (import.meta.hot) {
  import.meta.hot.dispose(() => controller.destroy());
}

function GameRoot() {
  const { status, error, view, actions } = useGame();
  if (status === 'error') {
    return (
      <main className="boot-cover">
        <div className="boot-cover-frame">
          <h1>Save recovery needed</h1>
          <p role="alert">{error}</p>
          <button type="button" onClick={() => void actions.startNewGame()}>
            Start a new local game
          </button>
          <label>
            Import a backup
            <input
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void actions.importBackup(file);
              }}
            />
          </label>
        </div>
      </main>
    );
  }
  if (status === 'loading' || !view) {
    return (
      <main className="boot-cover" aria-busy="true">
        <figure className="boot-cover-frame">
          <img src="/art/splash-screen.jpg" alt="" />
          <figcaption>
            <h1>Archipelago Ledger</h1>
            <p>Loading your latest safe harbor…</p>
          </figcaption>
        </figure>
      </main>
    );
  }
  return <App view={view} actions={actions} />;
}

const root = document.querySelector<HTMLDivElement>('#root');
if (!root) throw new Error('Missing #root application element');

createRoot(root).render(
  <StrictMode>
    <GameProvider controller={controller}>
      <GameRoot />
    </GameProvider>
  </StrictMode>,
);
