import test from 'node:test';
import assert from 'node:assert/strict';

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value)
};
const { parseYouTubeUrl, normalize, library, save, parseSavedLibrary, STORAGE_KEY } = await import('../js/modules/library-store.js');

test('nhận dạng các dạng link video YouTube', () => {
  const id = 'WJcQUXC0cMU';
  for (const url of [
    'https://www.youtube.com/watch?v=' + id + '&t=30',
    'https://youtu.be/' + id,
    'https://www.youtube.com/shorts/' + id,
    'https://www.youtube.com/embed/' + id,
    'https://music.youtube.com/watch?v=' + id
  ]) assert.equal(parseYouTubeUrl(url), id);
  assert.equal(parseYouTubeUrl('https://example.com/watch?v=' + id), null);
  assert.equal(parseYouTubeUrl('not a url'), null);
});

test('tìm kiếm tiếng Việt không dấu', () => {
  assert.equal(normalize('  Đạt G – Mở Lòng  '), 'dat g – mo long');
});

test('khởi tạo và lưu thư viện', () => {
  assert.equal(library.videos.length, 23);
  assert.equal(new Set(library.videos.map(v => v.id)).size, library.videos.length);
  assert.equal(save(), true);
  assert.equal(JSON.parse(storage.get('musicplay.library.v1')).videos.length, 23);
});

test('đọc lại dữ liệu đã lưu và bỏ qua dữ liệu không hợp lệ', () => {
  save();
  assert.deepEqual(parseSavedLibrary(storage.get(STORAGE_KEY)), library);
  assert.equal(parseSavedLibrary('{'), null);
  assert.equal(parseSavedLibrary('{"version":2}'), null);
  assert.equal(parseSavedLibrary(null), null);
});

test('báo thất bại khi trình duyệt không cho lưu', () => {
  const original = globalThis.localStorage;
  try {
    globalThis.localStorage = { setItem() { throw new Error('Storage unavailable'); } };
    assert.equal(save(), false);
  } finally {
    globalThis.localStorage = original;
  }
});
