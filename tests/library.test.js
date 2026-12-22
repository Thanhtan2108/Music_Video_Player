import test from 'node:test';
import assert from 'node:assert/strict';

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value)
};
const { parseYouTubeUrl, normalize, library, save } = await import('../js/modules/library-store.js');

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
