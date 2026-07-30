import { execFileSync } from 'node:child_process';

const output = execFileSync(
  'pnpm',
  ['exec', 'supabase', 'status', '-o', 'env'],
  { encoding: 'utf8' },
);

const values = Object.fromEntries(
  output
    .split('\n')
    .map((line) => line.match(/^([A-Z_]+)="?([^"]*)"?$/))
    .filter(Boolean)
    .map((match) => [match[1], match[2]]),
);

const url = values.API_URL ?? values.SUPABASE_URL;
const key =
  values.PUBLISHABLE_KEY ?? values.ANON_KEY ?? values.SUPABASE_ANON_KEY;
if (!url || !key) {
  throw new Error('Local Supabase URL or publishable key is unavailable');
}

const env = {
  ...process.env,
  E2E_SUPABASE: '1',
  VITE_SUPABASE_URL: url,
  VITE_SUPABASE_PUBLISHABLE_KEY: key,
};

execFileSync('pnpm', ['--filter', '@archipelago/web', 'build'], {
  env,
  stdio: 'inherit',
});
execFileSync(
  'pnpm',
  [
    'exec',
    'playwright',
    'test',
    '--project=accounts-local',
    'tests/e2e/accounts.spec.ts',
  ],
  { env, stdio: 'inherit' },
);
