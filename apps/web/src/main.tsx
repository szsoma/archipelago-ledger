import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { AuthProvider } from './auth/AuthProvider';
import { SupabaseAuthGateway, supabase } from './auth/supabase-auth-gateway';
import { GameController } from './game/game-controller';
import { GameProvider, useGame } from './game/game-context';
import { createBrowserSimulationClient } from './game/simulation-client';
import { BrowserConnectivity } from './persistence/connectivity';
import { createGameDatabase } from './persistence/database';
import { RemoteSaveRepository } from './persistence/remote-save-repository';
import { SaveRepository } from './persistence/save-repository';
import { SaveSyncCoordinator } from './persistence/save-sync-coordinator';
import './styles/index.css';
import './pwa';

const database = createGameDatabase();
const localSaves = new SaveRepository(database);
const authGateway = new SupabaseAuthGateway(supabase);
const remoteSaves = new RemoteSaveRepository(supabase);
const sync = new SaveSyncCoordinator(
  localSaves,
  remoteSaves,
  new BrowserConnectivity(),
);
const controller = new GameController(
  createBrowserSimulationClient(),
  localSaves,
  sync,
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
      <main className="grid min-h-dvh place-items-center p-4">
        <div className="max-w-md border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-3 text-center shadow-[inset_0_0_0_2px_var(--color-wood-900),0_6px_0_rgb(0_0_0_/_0.4)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
          <h1 className="text-parchment [text-shadow:0_2px_0_var(--color-wood-900)]">
            Save recovery needed
          </h1>
          <p role="alert">{error}</p>
          <button
            type="button"
            className="ledger-btn"
            onClick={() => void actions.startNewGame()}
          >
            <span className="ledger-btn-text">Start a new local game</span>
          </button>
          <label className="mt-4 grid gap-2 justify-items-start">
            Import a backup
            <input
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void actions.importBackup(file);
              }}
              className="border-0 bg-transparent px-0"
            />
          </label>
        </div>
      </main>
    );
  }
  if (status === 'loading' || !view) {
    return (
      <main className="grid min-h-dvh place-items-center p-4" aria-busy="true">
        <figure className="m-0 max-w-md border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-3 text-center shadow-[inset_0_0_0_2px_var(--color-wood-900),0_6px_0_rgb(0_0_0_/_0.4)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
          <img
            src="/art/splash-screen.jpg"
            alt=""
            className="block w-full border-2 border-wood-900 render-pixelated"
          />
          <figcaption className="pt-3">
            <h1 className="m-0 text-parchment tracking-wide [text-shadow:0_2px_0_var(--color-wood-900)]">
              Archipelago Ledger
            </h1>
            <p className="mb-0 text-foam">Loading your latest safe harbor…</p>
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
    <AuthProvider gateway={authGateway}>
      <GameProvider controller={controller}>
        <GameRoot />
      </GameProvider>
    </AuthProvider>
  </StrictMode>,
);
