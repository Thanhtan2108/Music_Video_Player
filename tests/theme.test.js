import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../js/theme.js', import.meta.url), 'utf8');
function setup({ legacyMedia = false, storageBlocked = false } = {}) {
  const handlers = {};
  const values = {};
  const select = { id:'theme', value:'' };
  const root = { theme:'', setAttribute: (_, value) => { root.theme = value; } };
  const media = { matches:false };
  if (legacyMedia) media.addListener = fn => { handlers.media = fn; };
  else media.addEventListener = (_, fn) => { handlers.media = fn; };
  const document = {
    documentElement:root, getElementById: () => select,
    addEventListener: (name, fn) => { handlers[name] = fn; },
    createEvent: () => ({ initEvent(name) { this.type = name; } }),
    dispatchEvent: event => handlers[event.type]?.()
  };
  const window = { matchMedia: () => media, addEventListener: (name, fn) => { handlers[name] = fn; } };
  const localStorage = {
    getItem(key) { if (storageBlocked) throw Error(); return values[key] || null; },
    setItem(key, value) { if (storageBlocked) throw Error(); values[key] = value; }
  };
  vm.runInNewContext(source, { window, document, localStorage });
  handlers.DOMContentLoaded();
  return { handlers, select, root, media, values, theme:window.MusicPlayTheme };
}

test('đổi sáng tối và theo máy với cả hai kiểu theo dõi giao diện', () => {
  for (const legacyMedia of [false, true]) {
    const state = setup({ legacyMedia });
    state.select.value = 'light'; state.handlers.change({ target:state.select });
    assert.equal(state.root.theme, 'light');
    assert.equal(state.values['musicplay.theme'], 'light');
    state.select.value = 'dark'; state.handlers.change({ target:state.select });
    assert.equal(state.root.theme, 'dark');
    state.select.value = 'system'; state.handlers.change({ target:state.select });
    state.media.matches = true; state.handlers.media();
    assert.equal(state.root.theme, 'light');
  }
});

test('vẫn đổi giao diện khi trình duyệt không cho lưu', () => {
  const state = setup({ storageBlocked:true });
  state.select.value = 'light'; state.handlers.change({ target:state.select });
  assert.equal(state.root.theme, 'light');
});

test('nhận cả input và change mà không đổi lại chế độ', () => {
  const state = setup();
  state.select.value = 'light';
  state.handlers.input({ target:state.select });
  state.handlers.change({ target:state.select });
  assert.equal(state.root.theme, 'light');
  assert.equal(state.theme.get(), 'light');
});
