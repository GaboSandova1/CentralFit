import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { isMaintenanceModeEnabled, maintenanceMode } from './maintenance';

test('maintenance mode accepts only explicit true or false values', () => {
  assert.equal(isMaintenanceModeEnabled(undefined), false);
  assert.equal(isMaintenanceModeEnabled('false'), false);
  assert.equal(isMaintenanceModeEnabled('true'), true);
  assert.throws(() => isMaintenanceModeEnabled('yes'), /MAINTENANCE_MODE/);
});

test('maintenance mode returns 503 and Retry-After while enabled', async () => {
  const app = express();
  app.use(maintenanceMode(true));
  app.get('/api', (_req, res) => res.json({ ok: true }));

  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));

  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Expected a TCP server address');

    const response = await fetch(`http://127.0.0.1:${address.port}/api`);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('retry-after'), '300');
    assert.deepEqual(await response.json(), {
      error: 'Sistema temporalmente en mantenimiento. Intenta de nuevo en unos minutos.',
    });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('maintenance mode passes requests through while disabled', async () => {
  const app = express();
  app.use(maintenanceMode(false));
  app.get('/api', (_req, res) => res.json({ ok: true }));

  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));

  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Expected a TCP server address');

    const response = await fetch(`http://127.0.0.1:${address.port}/api`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
