// Chrome DevTools protocol over --remote-debugging-pipe (Node built-ins only).
// Chrome reads commands on its fd 3 and writes replies on its fd 4; every
// message is one JSON object followed by a null byte.
import { spawn } from 'node:child_process';

/**
 * A CDP client on a pair of streams. send(method, params, sessionId) resolves
 * the result or rejects with the protocol error. Events are ignored.
 */
export function connectPipe(writable, readable) {
  let nextId = 1;
  let buf = Buffer.alloc(0);
  let closedErr = null;
  const pending = new Map();

  const fail = (err) => {
    if (closedErr) return;
    closedErr = err;
    for (const p of pending.values()) p.reject(err);
    pending.clear();
  };

  readable.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    for (let i = buf.indexOf(0); i !== -1; i = buf.indexOf(0)) {
      const text = buf.subarray(0, i).toString('utf8');
      buf = buf.subarray(i + 1);
      let msg;
      try {
        msg = JSON.parse(text);
      } catch {
        continue;
      }
      const p = msg.id !== undefined ? pending.get(msg.id) : null;
      if (!p) continue;
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(`${p.method} failed: ${msg.error.message}`));
      else p.resolve(msg.result ?? {});
    }
  });
  readable.on('close', () => fail(new Error('Chrome closed the DevTools pipe')));
  readable.on('error', fail);
  writable.on('error', fail);

  return {
    get closed() { return closedErr !== null; },
    send(method, params = {}, sessionId) {
      if (closedErr) return Promise.reject(closedErr);
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject, method });
        writable.write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
      });
    },
  };
}

/**
 * Start Chrome with the DevTools pipe on fd 3/4. Returns { cdp, exited, kill, log }.
 * exited resolves { code, signal } (or the spawn error) once the process is gone.
 */
export function launchChrome(chromePath, args) {
  const child = spawn(chromePath, args, { stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'] });
  let log = '';
  const keep = (d) => { log = (log + d).slice(-4000); };
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  const exited = new Promise((resolve) => {
    child.once('error', (error) => resolve({ code: null, signal: null, error }));
    child.once('exit', (code, signal) => resolve({ code, signal }));
  });
  const cdp = connectPipe(child.stdio[3], child.stdio[4]);
  return {
    cdp,
    exited,
    kill: () => { if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL'); },
    log: () => log,
  };
}
