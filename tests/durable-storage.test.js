import test from 'node:test';
import assert from 'node:assert/strict';
import { readDeviceLibrary, saveDeviceLibrary } from '../js/modules/durable-storage.js';

test('vẫn lưu localStorage khi IndexedDB không có', async () => {
  const library = { version:1, videos:[], categories:[] };
  let snapshot;
  const saved = await saveDeviceLibrary(library, () => {
    snapshot = JSON.stringify(library);
    return true;
  });
  assert.equal(saved, true);
  assert.equal(JSON.parse(snapshot).savedAt, library.savedAt);
});

test('báo lỗi khi cả hai nơi lưu đều không dùng được', async () => {
  assert.equal(await saveDeviceLibrary({}, () => false), false);
  assert.equal(await readDeviceLibrary(JSON.parse), null);
});
