import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillPattern, isAllowed, stripDisallowed } from './mandala.js';

test('solo acepta símbolos ASCII y espacios', () => {
  assert.ok(isAllowed('<> {} /\\ *+ ~'));
  assert.ok(!isAllowed('abc'));
  assert.ok(!isAllowed('01'));
  assert.ok(!isAllowed('ñ'));
  assert.ok(!isAllowed('日本'));
  assert.ok(!isAllowed('😀'));
  assert.equal(stripDisallowed('a<b>ñ1 😀*'), '<> *');
});

test('repite la entrada hasta el largo del anillo', () => {
  assert.equal(fillPattern('<>', 5), '<><><');
  assert.equal(fillPattern('*', 3), '***');
  assert.equal(fillPattern('   ', 5), null);
  assert.equal(fillPattern('', 5), null);
  assert.equal(fillPattern('a', 5), null);
});

test('rotateXY coincide con el Euler XYZ de three.js', async () => {
  const { rotateXY } = await import('./mandala.js');
  const { Euler, Vector3 } = await import('three');
  const close = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} != ${b}`));
  for (const [a, b] of [[0, 0], [0.7, -1.2], [Math.PI / 2, 0], [0, -Math.PI / 2], [2.1, 0.4]]) {
    for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
      const ref = new Vector3(...v).applyEuler(new Euler(a, b, 0));
      close(rotateXY(v, a, b), [ref.x, ref.y, ref.z]);
    }
  }
});

test('parseOrientation descarta formas inválidas', async () => {
  const { parseOrientation, DEFAULT_ORIENTATION } = await import('./mandala.js');
  const ok = { all: { x: 1, y: 2 }, rings: [{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 0, y: -1 }] };
  assert.equal(parseOrientation(ok), ok);
  assert.equal(parseOrientation(null), DEFAULT_ORIENTATION);
  assert.equal(parseOrientation({ x: 1, y: 2 }), DEFAULT_ORIENTATION); // forma vieja
  assert.equal(parseOrientation({ all: { x: 1, y: 2 }, rings: [{ x: 0, y: 0 }] }), DEFAULT_ORIENTATION);
  assert.equal(parseOrientation({ all: { x: 'a', y: 2 }, rings: ok.rings }), DEFAULT_ORIENTATION);
});
