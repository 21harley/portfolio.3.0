import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SYMBOLS, pickChar, remember } from './solar.js';

test('pickChar nunca repite los 2 últimos caracteres', () => {
  let recent = ['#'];
  for (let i = 0; i < 2000; i++) {
    const c = pickChar(recent);
    assert.ok(SYMBOLS.includes(c));
    assert.ok(!recent.includes(c), `repitió ${c} con historial ${recent}`);
    recent = remember(recent, c);
  }
});

test('un carácter vuelve a estar disponible tras dos choques', () => {
  let recent = remember(['a'], 'b'); // ['b', 'a']
  assert.deepEqual(recent, ['b', 'a']);
  recent = remember(recent, 'c'); // 'a' ya salió del historial
  assert.deepEqual(recent, ['c', 'b']);
  assert.equal(pickChar(['#', '!'], () => 0), '$'); // salta los dos excluidos
});

test('combine: un carácter por anillo y como mucho dos por planeta', async () => {
  const { combine } = await import('./solar.js');
  // Distintos: el objeto entra al anillo interior y el planeta conserva el suyo afuera.
  assert.deepEqual(combine(2, 'o', '{', []), { chars: ['{', 'o'], fresh: '{' });
  assert.deepEqual(combine(1, 'o', '{', []), { chars: ['{'], fresh: '{' });
  for (let i = 0; i < 500; i++) {
    // Iguales: ese se queda y el otro es aleatorio, distinto y sin repetir recientes.
    const two = combine(2, '#', '#', ['%']);
    assert.equal(two.chars.length, 2);
    assert.equal(two.chars[0], '#');
    assert.ok(!['#', '%'].includes(two.chars[1]));
    const one = combine(1, '#', '#', ['%']);
    assert.ok(!['#', '%'].includes(one.chars[0]));
  }
});
