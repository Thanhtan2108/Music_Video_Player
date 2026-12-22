import { normalize, makeId } from './library-store.js?v=7';

export const BUILTIN_GROUPS = [
  { id:'artist', name:'Ca sĩ', type:'artist' },
  { id:'genre', name:'Thể loại', type:'genre' },
  { id:'playlist', name:'Playlist', type:'playlist' }
];
export const getGroups = library => [...BUILTIN_GROUPS, ...(library.groups || [])];
export const parentOf = category => category.groupId || category.type;
export function childrenOf(library, groupId) {
  return library.categories.filter(category => parentOf(category) === groupId);
}
export function sortedChildren(library, groupId, query = '') {
  const term = normalize(query);
  return childrenOf(library, groupId)
    .filter(category => normalize(category.name).includes(term))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi', { sensitivity:'base' }));
}
export function ensureCollections(library) {
  let changed = false;
  if (!Array.isArray(library.groups)) { library.groups = []; changed = true; }
  const loose = library.categories.filter(c => c.type === 'custom' && !c.groupId);
  if (loose.length) {
    let group = library.groups.find(g => normalize(g.name) === 'khac');
    if (!group) {
      group = { id:makeId(), name:'Khác', type:'custom' };
      library.groups.push(group);
    }
    for (const c of loose) c.groupId = group.id;
    changed = true;
  }
  for (const video of library.videos) {
    if (attachArtist(library, video)) changed = true;
  }
  return changed;
}
export function attachArtist(library, video) {
  const name = String(video.artist || '').trim();
  if (!name) return false;
  let category = library.categories.find(c => c.type === 'artist' && normalize(c.name) === normalize(name));
  let changed = false;
  if (!category) {
    category = { id:makeId(), name, type:'artist' };
    library.categories.push(category);
    changed = true;
  }
  if (!Array.isArray(video.categoryIds)) { video.categoryIds = []; changed = true; }
  if (!video.categoryIds.includes(category.id)) {
    video.categoryIds.push(category.id);
    changed = true;
  }
  return changed;
}

export function pruneEmptyCollections(library) {
  const used = new Set(library.videos.flatMap(video => Array.isArray(video.categoryIds) ? video.categoryIds : []));
  const removed = library.categories.filter(category =>
    ['artist', 'genre', 'playlist'].includes(category.type) && !used.has(category.id));
  if (!removed.length) return false;
  const removedIds = new Set(removed.map(category => category.id));
  library.categories = library.categories.filter(category => !removedIds.has(category.id));
  return true;
}
