import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { getGroups, childrenOf, sortedChildren, ensureCollections, attachArtist, pruneEmptyCollections } = await import('../js/modules/collections.js');

test('xóa mục ca sĩ, thể loại và playlist khi không còn video', () => {
  const library = { categories:[
    { id:'a', type:'artist' }, { id:'g', type:'genre' },
    { id:'p', type:'playlist' }, { id:'q', type:'playlist' },
    { id:'c', type:'custom' }
  ], videos:[{ categoryIds:['a','g','p'] }, { categoryIds:['a'] }] };
  assert.equal(pruneEmptyCollections(library), true);
  assert.deepEqual(library.categories.map(c => c.id), ['a','g','p','c']);
  library.videos.shift();
  assert.equal(pruneEmptyCollections(library), true);
  assert.deepEqual(library.categories.map(c => c.id), ['a','c']);
  assert.equal(pruneEmptyCollections(library), false);
});

test('chuyển ca sĩ và mục cũ vào đúng nhóm', () => {
  const library = {
    categories: [{ id:'remix', name:'Remix', type:'genre' }, { id:'old', name:'Buổi sáng', type:'custom' }],
    videos: [{ artist:'Sơn Tùng', categoryIds:['remix'] }, { artist:'Son Tung', categoryIds:[] }]
  };
  assert.equal(ensureCollections(library), true);
  assert.equal(childrenOf(library, 'genre')[0].name, 'Remix');
  const artists = childrenOf(library, 'artist');
  assert.equal(artists.length, 1);
  assert.ok(library.videos.every(v => v.categoryIds.includes(artists[0].id)));
  const custom = getGroups(library).find(g => g.type === 'custom');
  assert.equal(childrenOf(library, custom.id)[0].id, 'old');
  assert.equal(ensureCollections(library), false);
  assert.equal(attachArtist(library, library.videos[0]), false);
});

test('mục con thuộc đúng nhóm tùy chỉnh', () => {
  const library = {
    groups:[{ id:'g1', name:'Thời gian', type:'custom' }],
    categories:[{ id:'c1', name:'Buổi sáng', type:'custom', groupId:'g1' }],
    videos:[]
  };
  assert.equal(ensureCollections(library), false);
  assert.equal(childrenOf(library, 'g1').length, 1);
  assert.equal(childrenOf(library, 'genre').length, 0);
});

test('sắp xếp A-Z và tìm không dấu trong từng nhóm', () => {
  const library = { categories:[
    { id:'1', name:'Remix', type:'genre' },
    { id:'2', name:'Đà Lạt', type:'genre' },
    { id:'3', name:'Acoustic', type:'genre' },
    { id:'4', name:'Remix Việt', type:'playlist' }
  ] };
  assert.deepEqual(sortedChildren(library, 'genre').map(c => c.name), ['Acoustic','Đà Lạt','Remix']);
  assert.deepEqual(sortedChildren(library, 'genre', 'da lat').map(c => c.id), ['2']);
  assert.deepEqual(sortedChildren(library, 'genre', 'remix').map(c => c.id), ['1']);
});
