/**
 * Builds, starts and stops a generated project, one implementation for each flavor.
 *
 * Every `start` resolves to `{ url, stop }`. `stop` only ends what `start` began.
 */

import { execFile, spawn } from 'node:child_process';
import { closeSync, openSync, readFileSync, readdirSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { basename, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

// Without a reachable license server a start takes more than half a minute longer
const START_TIMEOUT_MS = 240_000;
const BBJ_LICENSE_TIMEOUT_MS = 600_000;
const JETTY_PORT = 8080;
const BBJ_URL = process.env.PARITY_BBJ_URL ?? 'http://localhost:8888';

/** The application could not be built or started, which says nothing about parity. */
export class AppError extends Error {}

function mvn(dir, args) {
  return new Promise((resolve, reject) => {
    execFile('mvn', ['-B', '-ntp', ...args], { cwd: dir, maxBuffer: 64 * 1024 * 1024 }, (error, stdout) => {
      if (!error) {
        resolve(stdout);
        return;
      }

      const lines = stdout.split('\n').filter((line) => line.includes('[ERROR]')).slice(0, 8);
      reject(new AppError(`mvn ${args.join(' ')} failed\n${lines.join('\n') || error.message}`));
    });
  });
}

function isListening(port) {
  return new Promise((resolve) => {
    const socket = connect(port, 'localhost');
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => resolve(false));
  });
}

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function assertFree(port) {
  if (await isListening(port)) {
    throw new AppError(`Port ${port} is in use. Stop the program that uses it and try again`);
  }
}

/** BBjShip answers with 503 while all BBj licenses are in use, until some sessions ended. */
async function waitForBBjShip() {
  const deadline = Date.now() + BBJ_LICENSE_TIMEOUT_MS;
  for (let waiting = false; ; waiting = true) {
    const response = await fetch(`${BBJ_URL}/webforj-bbjship/version`).catch(() => null);
    if (response && response.status < 500 && response.status !== 404) {
      return;
    }
    if (response?.status !== 503 || Date.now() > deadline) {
      throw new AppError(`BBjShip does not answer at ${BBJ_URL} (${response ? `HTTP ${response.status}` : 'no connection'})`);
    }
    if (!waiting) {
      console.log('  waiting for BBjShip, the BBj licenses are probably all in use');
    }
    await sleep(5000);
  }
}

/** Fails early when a flavor can't run on this machine, before anything is generated or built. */
export async function checkRequirements(flavor) {
  if (flavor === 'webforj') {
    await assertFree(JETTY_PORT);
  }
  if (flavor === 'webforj-bbj') {
    await waitForBBjShip();
  }
}

/** Runs a server in its own process group, so that stopping it also ends the processes it forks. */
async function serve(command, args, dir, port) {
  await assertFree(port);

  const log = join(dir, 'target', 'parity-server.log');
  const fd = openSync(log, 'w');
  const child = spawn(command, args, { cwd: dir, stdio: ['ignore', fd, fd], detached: true });
  closeSync(fd);

  let failure;
  child.once('error', (error) => { failure = error.message; });
  child.once('exit', (code) => { failure ??= `exited with code ${code}`; });

  const signal = (name) => {
    try {
      process.kill(-child.pid, name);
      return true;
    } catch {
      return false;
    }
  };
  const killOnExit = () => signal('SIGKILL');
  process.once('exit', killOnExit);

  const stop = async () => {
    signal('SIGTERM');
    for (let i = 0; i < 40 && signal(0); i++) {
      await sleep(250);
    }
    signal('SIGKILL');
    process.off('exit', killOnExit);
    for (let i = 0; i < 40 && (await isListening(port)); i++) {
      await sleep(250);
    }
  };

  const url = `http://localhost:${port}`;
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline && !failure) {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null);
    if (response?.ok) {
      return { url, stop };
    }
    await sleep(500);
  }

  await stop();
  const tail = readFileSync(log, 'utf8').split('\n').slice(-15).join('\n');
  throw new AppError(`The server ${failure ?? 'did not answer in time'}\n${tail}`);
}

async function startSpring(dir) {
  await mvn(dir, ['clean', 'package', '-DskipTests']);
  const jar = readdirSync(join(dir, 'target')).find((file) => file.endsWith('.jar'));
  const port = await findFreePort();

  return serve('java', ['-jar', join('target', jar), `--server.port=${port}`, '--spring.profiles.active=prod'], dir, port);
}

async function startJetty(dir) {
  await mvn(dir, ['clean', 'package', '-Pprod', '-DskipTests']);

  return serve('mvn', ['-B', '-ntp', 'jetty:run-war', '-Pprod', '-DskipTests'], dir, JETTY_PORT);
}

async function startBBj(dir) {
  const deployment = `-Dwebforj.bbj.deployment.url=${BBJ_URL}/webforj-bbjship`;
  const stop = async () => {
    await waitForBBjShip();
    await mvn(dir, ['webforj:bbj-undeploy', deployment]);
  };

  await waitForBBjShip();
  await mvn(dir, ['clean', 'package', 'webforj:bbj-deploy', '-Pprod', '-DskipTests', deployment]);

  return { url: `${BBJ_URL}/webapp/${basename(dir)}`, stop };
}

const STARTERS = { 'webforj-spring': startSpring, webforj: startJetty, 'webforj-bbj': startBBj };

export async function startApp(flavor, dir) {
  const { url, stop } = await STARTERS[flavor](dir);
  let stopping;

  return { url, stop: () => (stopping ??= stop()) };
}
