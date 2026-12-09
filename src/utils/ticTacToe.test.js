import { test } from 'node:test';
import assert from 'node:assert/strict';
import { result } from './ticTacToe.js';

test('ticTacToe result', () => {
  assert.equal(result(Array(9).fill('')), null);
  assert.equal(result(['X', 'X', 'X', '', 'O', 'O', '', '', '']), 'X');
  assert.equal(result(['O', 'X', 'X', '', 'O', 'X', '', '', 'O']), 'O');
  assert.equal(result(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']), 'draw');
  // última jugada gana con tablero lleno: gana, no empate
  assert.equal(result(['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', 'X']), 'X');
});
