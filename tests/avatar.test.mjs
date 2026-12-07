import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanAvatar, AV_MAX, isClean } from '../public/js/clean.js';
import { isClean as serverIsClean } from '../api/moderation.js';

test('typed avatars: printable ascii, trimmed, capped, friendly', () => {
  assert.equal(cleanAvatar('(^_^)'), '(^_^)');
  assert.equal(cleanAvatar('  (o_o)  '), '(o_o)');
  assert.equal(cleanAvatar('d(-_-)b'), 'd(-_-)b');
  assert.equal(cleanAvatar('<(  )>'), '<( )>', 'spaces are squashed');
  assert.equal(cleanAvatar('x'.repeat(AV_MAX)), 'x'.repeat(AV_MAX));
  assert.equal(cleanAvatar('x'.repeat(AV_MAX + 1)), '', 'too long');
  assert.equal(cleanAvatar(''), '');
  assert.equal(cleanAvatar('   '), '');
  assert.equal(cleanAvatar('(•‿•)'), '', 'not ascii');
  assert.equal(cleanAvatar('a\nb'), 'a b', 'one line');
  assert.equal(cleanAvatar('\u0007(x)'), '', 'control chars');
  assert.equal(cleanAvatar('sh!t'), '', 'filtered like names');
  assert.equal(cleanAvatar('<script>'), '<script>', 'stored as text only, never as html');
});

test('the browser and the server share one word filter', () => {
  for (const s of ['grape', 'peacock', 'f4ck', 'fuck', 'n4z1', '(^_^)']) assert.equal(isClean(s), serverIsClean(s), s);
});
