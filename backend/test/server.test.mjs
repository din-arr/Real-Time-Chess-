import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import WebSocket from 'ws';

function waitForMessage(socket, type) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('message', onMessage);
      reject(new Error('Timed out waiting for ' + type));
    }, 4000);
    function onMessage(raw) {
      const message = JSON.parse(raw.toString());
      if (message.type !== type) return;
      clearTimeout(timer);
      socket.off('message', onMessage);
      resolve(message);
    }
    socket.on('message', onMessage);
  });
}

test('room creation, joining, move relay and unknown room', { timeout: 20000 }, async (t) => {
  const sockets = [];
  t.after(() => { for (const socket of sockets) socket.terminate(); });
  const { createServer } = await import('node:net');
  const probe = createServer();
  await new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolve);
  });
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  t.after(() => child.kill());
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server failed to start')), 5000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited: ' + code)); });
    child.stdout.on('data', chunk => {
      if (chunk.toString().includes('WebSocket server is listening')) {
        clearTimeout(timer);
        resolve();
      }
    });
  });

  async function connect() {
    const socket = new WebSocket('ws://127.0.0.1:' + port);
    sockets.push(socket);
    await once(socket, 'open');
    return socket;
  }
  const a = await connect();
  const b = await connect();
  const initial = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const created = waitForMessage(a, 'created');
  a.send(JSON.stringify({ type: 'create', fen: initial }));
  const { gameId, color } = await created;
  assert.ok(gameId);
  assert.ok(['white', 'black'].includes(color));
  const joined = waitForMessage(b, 'joined');
  b.send(JSON.stringify({ type: 'join', gameId }));
  assert.equal((await joined).fen, initial);

  const next = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  const move = { from: 'e2', to: 'e4' };
  const relayed = waitForMessage(b, 'move');
  a.send(JSON.stringify({ type: 'move', gameId, move, fen: next }));
  assert.deepEqual(await relayed, { type: 'move', gameId, move, fen: next });
  const missing = waitForMessage(b, 'error');
  b.send(JSON.stringify({ type: 'join', gameId: 'missing-room' }));
  assert.equal((await missing).message, 'Game not found');
});
