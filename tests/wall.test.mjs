import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeWall, decodeWall, WALL_CODE_MAX } from '../public/js/wall.js';

test('live wallpaper links: round trip for code and zen designs', () => {
  const c = { k: 'c', c: "function draw(x, y, t = 0) {\n  return sin(x / 4 + t) > 0 ? '#' : ' '\n}\n", w: 64, h: 32, t: 'my waves' };
  assert.deepEqual(decodeWall(encodeWall(c)), c);
  const z = { k: 'z', z: { mode: 'waves', c1: '#4fffc8', c2: '#a98bff', chars: '.-~=' } };
  assert.deepEqual(decodeWall(encodeWall(z)), z);
  const blocks = { k: 'z', z: { mode: 'clouds', chars: '.:░░▒▒▓▓██' } };
  assert.deepEqual(decodeWall(encodeWall(blocks)), blocks, 'zen block characters survive');
});

test('live wallpaper links: size caps and bad input are rejected', () => {
  const ok = { k: 'c', c: 'function draw(){return "#"}', w: 64, h: 32 };
  assert.equal(encodeWall({ ...ok, c: 'x'.repeat(WALL_CODE_MAX + 1) }), null, 'code too long');
  assert.equal(encodeWall({ ...ok, c: 'return "❄"' }), null, 'ASCII only');
  assert.equal(encodeWall({ ...ok, w: 500 }), null, 'grid too wide');
  assert.equal(encodeWall({ ...ok, h: 2 }), null, 'grid too short');
  assert.equal(encodeWall({ ...ok, c: '   ' }), null, 'empty code');
  assert.equal(encodeWall({ k: 'x' }), null, 'unknown kind');
  assert.equal(decodeWall('not base64!'), null);
  assert.equal(decodeWall('A'.repeat(20000)), null, 'payload too long');
  assert.equal(decodeWall(btoa('{"k":"c","c":"a","w":1,"h":1}').replace(/=+$/, '')), null, 'caps apply when decoding too');
  assert.equal(decodeWall(btoa('[1,2,3]')), null);
  const t = decodeWall(encodeWall({ ...ok, t: 'tit\u0000le' + 'x'.repeat(60) }));
  assert.ok(t.t.length <= 40 && !t.t.includes('\u0000'), 'titles are cleaned');
});
