// Arranca servidor y cliente a la vez en Windows, macOS y Linux (sin depender de «&» del shell).
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = ['server', 'client'].map((w) =>
  spawn(npm, ['run', 'dev', '-w', w], { stdio: 'inherit', shell: process.platform === 'win32' }),
);
const stop = () => {
  for (const c of children) if (!c.killed) c.kill();
  process.exit();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const c of children) c.on('exit', (code) => code && stop());
