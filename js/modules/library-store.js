import { PLAYLISTS } from '../data/videos.js';

const KEY = 'musicplay.library.v1';
const initial = () => ({
  version: 1,
  theme: 'system',
  autoNext: true,
  categories: [
    { id: 'seed-playlist', name: 'Nhạc Trẻ Remix', type: 'playlist' },
    { id: 'seed-genre', name: 'Remix', type: 'genre' }
  ],
  videos: PLAYLISTS.flatMap(p => p.videos.map(v => ({
    id: v.id, title: v.title, artist: v.artist,
    categoryIds: ['seed-playlist', 'seed-genre'],
    favorite: false, plays: 0, addedAt: 0
  })))
});

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && saved.version === 1 && Array.isArray(saved.videos) && Array.isArray(saved.categories)) return saved;
  } catch (error) {
    console.warn('Không đọc được thư viện đã lưu.', error);
  }
  return initial();
}

export const library = load();
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(library));
    return true;
  } catch (error) {
    console.warn('Không lưu được thư viện.', error);
    return false;
  }
}
export function normalize(value) {
  return String(value ?? '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
}
export function parseYouTubeUrl(value) {
  try {
    const url = new URL(value.trim());
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    let id = null;
    if (host === 'youtu.be') id = url.pathname.split('/')[1];
    else if (['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'watch') id = url.searchParams.get('v');
      else if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) id = parts[1];
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id || '') ? id : null;
  } catch { return null; }
}
export const thumbnail = id => 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/mqdefault.jpg';
export const typeLabel = { playlist: 'Playlist', genre: 'Thể loại', artist: 'Ca sĩ', custom: 'Khác' };
export const makeId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
