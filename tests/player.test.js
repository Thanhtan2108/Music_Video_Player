import test from 'node:test';
import assert from 'node:assert/strict';

test('hiển thị yêu cầu phát khi bị chặn và phát lại bằng thao tác trực tiếp', async () => {
  let events, plays = 0, blocked = 0;
  globalThis.location = { origin:'https://example.test' };
  globalThis.window = { YT:{ Player:class {
    constructor(id, options) { events = options.events; }
    playVideo() { plays++; }
    getPlayerState() { return -1; }
    stopVideo() {}
  } } };
  const player = await import('../js/modules/player.js');
  player.configurePlayer({ ended() {}, state() {}, error() {}, blocked() { blocked++; } });
  await player.playId('abcdefghijk');
  events.onReady();
  events.onAutoplayBlocked();
  assert.equal(blocked, 1);
  const before = plays;
  assert.equal(player.startPlayback(), true);
  assert.equal(plays, before + 1);
  player.stop();
});
