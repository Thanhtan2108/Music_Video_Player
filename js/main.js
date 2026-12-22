import { library, save, normalize, parseYouTubeUrl, thumbnail, makeId, STORAGE_KEY, parseSavedLibrary } from './modules/library-store.js?v=7';
import { configurePlayer, playId, toggle, stop } from './modules/player.js?v=10';
import { icon } from './modules/icons.js';
import { initPlayerLayout } from './modules/player-layout.js?v=10';
import { getGroups, childrenOf, sortedChildren, parentOf, ensureCollections, attachArtist, pruneEmptyCollections } from './modules/collections.js?v=8';
import { readDeviceLibrary, saveDeviceLibrary } from './modules/durable-storage.js?v=9';

const deviceLibrary = await readDeviceLibrary(parseSavedLibrary);
if (deviceLibrary && (Number(deviceLibrary.savedAt) || 0) > (Number(library.savedAt) || 0)) {
  for (const key of Object.keys(library)) delete library[key];
  Object.assign(library, deviceLibrary);
}

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
let view = 'all';
let query = '';
let currentId = null;
let queue = [];
let playing = false;
let editingId = null;
let categoryMode = 'group';
let categoryParent = null;
const expandedGroups = new Set();
const groupQueries = new Map();
let fetchVersion = 0;
let toastTimer;
let storageFailed = false;
let saveAttempt = 0;
const media = matchMedia('(prefers-color-scheme: light)');

function toast(message) {
  if (storageFailed) message = 'Không lưu được. Hãy sao lưu thư viện trước khi đóng trang.';
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3000);
}
async function persist() {
  const attempt = ++saveAttempt;
  $('device-status').textContent = 'Đang lưu trên trình duyệt…';
  const saved = await saveDeviceLibrary(library, save);
  if (attempt !== saveAttempt) return;
  storageFailed = !saved;
  $('device-status').textContent = saved ? 'Đã lưu trên trình duyệt' : 'Chưa lưu được';
  $('storage-warning').hidden = !storageFailed;
  if (storageFailed) toast('Không lưu được thư viện.');
}
$('check-storage').onclick = async () => {
  try {
    const persistence = navigator.storage?.persist ? await navigator.storage.persist() : false;
    const saved = await persist();
    const local = (() => { try { return parseSavedLibrary(localStorage.getItem(STORAGE_KEY)); } catch { return null; } })();
    const device = await readDeviceLibrary(parseSavedLibrary);
    const verified = [local, device].some(record => record && record.savedAt === library.savedAt);
    toast(verified ? (persistence ? 'Đã kiểm tra lưu và cấp lưu trữ bền vững.' : 'Đã kiểm tra lưu trên trình duyệt.') : 'Chưa xác nhận được dữ liệu đã lưu. Hãy sao lưu.');
  } catch { toast('Không kiểm tra được lưu trữ. Hãy sao lưu.'); }
};
function applyTheme() {
  const theme = library.theme || 'system';
  document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'light' : 'dark') : theme;
  $('theme-label').textContent = ({ system:'Theo máy', dark:'Tối', light:'Sáng' })[theme] || 'Theo máy';
  $('theme').setAttribute('aria-label', 'Giao diện hiện tại: ' + $('theme-label').textContent + '. Nhấn để đổi.');
}
if (media.addEventListener) media.addEventListener('change', applyTheme);
else media.addListener(applyTheme);
$('theme').addEventListener('click', () => {
  library.theme = ({ system:'light', light:'dark', dark:'system' })[library.theme || 'system'] || 'system';
  applyTheme();
  persist();
});
const videoById = id => library.videos.find(v => v.id === id);
const categoryById = id => library.categories.find(c => c.id === id);
const categoryIcon = type => ({ playlist:'list', genre:'music', artist:'user', custom:'folder' }[type] || 'folder');
const navItems = [
  ['all','library','Tất cả video'],
  ['favorites','heart','Yêu thích'], ['popular','chart','Nghe nhiều']
];
function navButton(id, symbol, name) {
  return '<button class="nav-item ' + (view === id && !query ? 'active' : '') + '" data-view="' + esc(id) + '">' + icon(symbol) + '<span>' + esc(name) + '</span></button>';
}
function renderNav() {
  $('main-nav').innerHTML = navItems.map(([id, symbol, name]) => navButton(id,symbol,name)).join('');
  $('category-nav').innerHTML = getGroups(library).map(group => {
    const open = expandedGroups.has(group.id);
    const children = childrenOf(library, group.id);
    const active = children.some(c => view === 'cat:' + c.id) && !query;
    return '<div class="collection-group"><button class="nav-item group-toggle ' + (active ? 'group-active' : '') +
      '" data-group="' + esc(group.id) + '" aria-expanded="' + open + '">' + icon(categoryIcon(group.type)) +
      '<span>' + esc(group.name) + '</span><span class="group-chevron">' + (open ? '⌄' : '›') + '</span></button>' +
      (open ? '<div class="group-children">' +
        '<input class="group-search" type="search" data-group-search="' + esc(group.id) +
        '" aria-label="Tìm trong ' + esc(group.name) + '" placeholder="Tìm trong ' + esc(group.name) + '..." value="' +
        esc(groupQueries.get(group.id) || '') + '">' +
        '<div class="group-results" data-group-results="' + esc(group.id) + '">' + groupResults(group.id) + '</div>' +
        '<button class="add-child" data-child="' + esc(group.id) + '">' + icon('plus') +
        '<span>' + esc(childLabel(group)) + '</span></button></div>' : '') + '</div>';
  }).join('');
}
function groupResults(groupId) {
  const term = groupQueries.get(groupId) || '';
  const children = sortedChildren(library, groupId, term);
  return children.length ? children.map(c => navButton('cat:' + c.id, categoryIcon(c.type), c.name)).join('') :
    '<p class="group-empty">' + (term.trim() ? 'Không tìm thấy mục phù hợp' : 'Chưa có mục con') + '</p>';
}
$('category-nav').addEventListener('input', event => {
  const input = event.target.closest('[data-group-search]');
  if (!input) return;
  const groupId = input.dataset.groupSearch;
  groupQueries.set(groupId, input.value);
  const results = [...$('category-nav').querySelectorAll('[data-group-results]')]
    .find(el => el.dataset.groupResults === groupId);
  if (results) results.innerHTML = groupResults(groupId);
});
function childLabel(group) {
  return ({ artist:'Thêm ca sĩ', genre:'Thêm thể loại', playlist:'Thêm playlist' })[group.type] || 'Thêm mục con';
}
function closeMenu() {
  document.body.classList.remove('menu-open');
  $('scrim').hidden = true;
}
function navigate(next) {
  view = next;
  query = '';
  $('search').value = '';
  closeMenu();
  render();
  $('content').scrollTo({ top:0, behavior:'smooth' });
}
function categoryNames(v) {
  return (v.categoryIds || []).map(id => categoryById(id)?.name).filter(Boolean);
}
function matchingVideos() {
  if (query) {
    const term = normalize(query);
    return library.videos.filter(v => normalize([v.title,v.artist,...categoryNames(v)].join(' ')).includes(term));
  }
  if (view === 'favorites') return library.videos.filter(v => v.favorite);
  if (view === 'popular') return library.videos.filter(v => v.plays > 0).sort((a,b) => b.plays - a.plays);
  if (view.startsWith('cat:')) return library.videos.filter(v => v.categoryIds?.includes(view.slice(4)));
  if (view.startsWith('artist:')) return library.videos.filter(v => normalize(v.artist) === normalize(view.slice(7)));
  return [...library.videos].sort((a,b) => (b.addedAt || 0) - (a.addedAt || 0));
}
function card(v) {
  return '<article class="video-card ' + (v.id === currentId ? 'selected' : '') + '">' +
    '<button class="thumb" data-play="' + esc(v.id) + '" aria-label="Phát ' + esc(v.title) + '">' +
    '<img src="' + thumbnail(v.id) + '" alt="" loading="lazy"><span class="thumb-play">' + icon('play') + '</span></button>' +
    '<div class="card-body"><div class="card-info"><h3 class="card-title">' + esc(v.title) + '</h3>' +
    '<p class="card-artist">' + esc(v.artist || 'Chưa có nghệ sĩ') + '</p>' +
    '<p class="card-meta">' + (v.plays ? esc(v.plays) + ' lượt phát' : esc(categoryNames(v)[0] || 'Thư viện')) + '</p></div>' +
    '<div><button class="icon-btn favorite ' + (v.favorite ? 'on' : '') + '" data-favorite="' + esc(v.id) + '" aria-label="' + (v.favorite ? 'Bỏ yêu thích' : 'Yêu thích') + '">' + icon('heart') + '</button>' +
    '<button class="icon-btn favorite" data-edit="' + esc(v.id) + '" aria-label="Chỉnh sửa video" title="Chỉnh sửa">···</button></div></div></article>';
}
function grid(videos) {
  return videos.length ? '<div class="video-grid">' + videos.map(card).join('') + '</div>' :
    '<div class="empty">Chưa có video ở đây.<br><button class="text-btn" data-action="add">+ Thêm video</button></div>';
}
function sectionHead(title, subtitle, count) {
  return '<div class="section-head"><div><h2>' + esc(title) + '</h2><p>' + esc(subtitle) + '</p></div>' +
    (count === undefined ? '' : '<span class="count-pill">' + count + ' video</span>') + '</div>';
}
function hero() {
  return '<section class="hero"><div class="hero-copy"><div class="eyebrow">KHÔNG GIAN ÂM NHẠC</div>' +
    '<h1>Thư viện của bạn</h1><p>Lưu những video yêu thích, sắp xếp theo cách của bạn và nghe bất cứ lúc nào.</p>' +
    '<button class="primary-btn" data-action="add">' + icon('plus') + ' Thêm video</button></div>' +
    '<div class="record-art" aria-hidden="true"><div class="record"><div class="record-label">♫</div></div></div></section>';
}
function categoryTiles(items) {
  return items.length ? '<div class="category-grid">' + items.map(c =>
    '<button class="category-tile" data-view="' + esc(c.view) + '"><span class="tile-icon">' + icon(c.icon) +
    '</span><strong>' + esc(c.name) + '</strong><small>' + c.count + ' video</small></button>').join('') + '</div>' :
    '<div class="empty">Chưa có mục nào. Hãy tạo mục mới hoặc thêm video.</div>';
}
function render() {
  if (view.startsWith('cat:') && !categoryById(view.slice(4))) view = 'all';
  renderNav();
  const content = $('content');
  if (query) {
    const videos = matchingVideos();
    const cats = library.categories.filter(c => normalize(c.name).includes(normalize(query)));
    content.innerHTML = '<div class="page-heading"><div class="eyebrow">THƯ VIỆN</div><h1>Kết quả tìm kiếm</h1><p>“' + esc(query) + '”</p></div>' +
      (cats.length ? '<section class="section">' + sectionHead('Bộ sưu tập','Các mục phù hợp') +
        categoryTiles(cats.map(c => ({name:c.name,view:'cat:' + c.id,icon:categoryIcon(c.type),count:library.videos.filter(v => v.categoryIds?.includes(c.id)).length}))) + '</section>' : '') +
      '<section class="section">' + sectionHead('Video','Video phù hợp',videos.length) + grid(videos) + '</section>';
    return;
  }
  const videos = matchingVideos();
  if (view === 'all') {
    content.innerHTML = hero() + '<section class="section">' + sectionHead('Tất cả video','Toàn bộ video đã lưu trong thư viện',videos.length) + grid(videos) + '</section>';
  } else {
    const titles = { all:'Tất cả video', favorites:'Yêu thích', popular:'Nghe nhiều' };
    const title = titles[view] || (view.startsWith('cat:') ? categoryById(view.slice(4))?.name : view.slice(7)) || 'Thư viện';
    const subtitle = view === 'popular' ? 'Sắp xếp theo số lượt phát trên thiết bị này' : 'Video trong bộ sưu tập';
    content.innerHTML = '<div class="page-heading"><div class="eyebrow">THƯ VIỆN</div><h1>' + esc(title) + '</h1><p>' + subtitle + '</p></div>' +
      sectionHead('Video',subtitle,videos.length) + grid(videos);
  }
}

function selectVideo(id, keepQueue = false) {
  const v = videoById(id);
  if (!v) return;
  if (!keepQueue) {
    queue = matchingVideos().map(item => item.id);
    if (!queue.includes(id)) queue = library.videos.map(item => item.id);
  }
  currentId = id;
  v.plays = (v.plays || 0) + 1;
  persist();
  $('dock').hidden = false;
  $('video-panel').hidden = false;
  $('dock-title').textContent = v.title;
  $('dock-artist').textContent = v.artist || 'YouTube';
  $('dock-image').src = thumbnail(id);
  updateDockFavorite();
  playId(id);
  render();
}
function move(direction, automatic = false) {
  if (!queue.length) return;
  const index = queue.indexOf(currentId);
  const next = index + direction;
  if (next < 0 || next >= queue.length) {
    if (direction > 0 && !automatic) return selectVideo(queue[0], true);
    if (direction < 0) return selectVideo(queue[queue.length - 1], true);
    return;
  }
  selectVideo(queue[next], true);
}
function updatePlay(state) {
  playing = state;
  $('play').innerHTML = icon(state ? 'pause' : 'play');
  $('play').setAttribute('aria-label', state ? 'Tạm dừng' : 'Phát');
}
function updateDockFavorite() {
  const favorite = Boolean(videoById(currentId)?.favorite);
  const button = $('dock-favorite');
  button.classList.toggle('on', favorite);
  button.setAttribute('aria-pressed', String(favorite));
  button.setAttribute('aria-label', favorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích');
  button.title = favorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích';
}
function toggleFavorite(id) {
  const v = videoById(id);
  if (!v) return;
  v.favorite = !v.favorite;
  persist();
  updateDockFavorite();
  render();
  toast(v.favorite ? 'Đã thêm vào yêu thích.' : 'Đã bỏ yêu thích.');
}
$('dock-favorite').onclick = () => toggleFavorite(currentId);
configurePlayer({
  state:updatePlay,
  ended:() => { if (library.autoNext) move(1, true); else updatePlay(false); },
  blocked:() => { updatePlay(false); toast('Trình duyệt chặn tự phát. Hãy nhấn Play trên khung YouTube.'); },
  error:() => { updatePlay(false); toast('Không phát được video này. Hãy thử video khác hoặc mở trên YouTube.'); }
});
$('prev').onclick = () => move(-1);
$('next').onclick = () => move(1);
$('play').onclick = () => { if (!toggle() && currentId) playId(currentId); };
$('toggle-video').onclick = () => {
  if (currentId) window.open('https://www.youtube.com/watch?v=' + encodeURIComponent(currentId), '_blank', 'noopener,noreferrer');
};
$('stop').onclick = () => { stop(); currentId = null; $('dock').hidden = true; updatePlay(false); render(); };
$('auto-next').onchange = e => { library.autoNext = e.target.checked; persist(); };
$('auto-next').checked = library.autoNext !== false;

function options(selected = []) {
  $('category-options').innerHTML = getGroups(library).map(group => {
    const children = sortedChildren(library, group.id);
    return '<details class="option-group" ' + (children.some(c => selected.includes(c.id)) ? 'open' : '') +
      '><summary>' + esc(group.name) + '</summary><div class="option-children">' +
      (children.length ? children.map(c =>
        '<label><input type="checkbox" value="' + esc(c.id) + '" ' + (selected.includes(c.id) ? 'checked' : '') + '> ' +
        esc(c.name) + '</label>').join('') : '<span>Chưa có mục con</span>') + '</div></details>';
  }).join('');
}
function selectedOptions() {
  return [...$('category-options').querySelectorAll('input:checked')].map(el => el.value);
}
function openVideo(id = null) {
  editingId = id;
  fetchVersion++;
  $('video-form').reset();
  $('video-url').readOnly = Boolean(id);
  $('remove-video').hidden = !id;
  $('url-status').textContent = '';
  const v = id && videoById(id);
  if (v) {
    $('video-url').value = 'https://www.youtube.com/watch?v=' + v.id;
    $('video-title').value = v.title;
    $('video-artist').value = v.artist || '';
  }
  $('video-dialog').querySelector('h2').textContent = v ? 'Chỉnh sửa video' : 'Thêm video';
  options(v?.categoryIds || []);
  $('video-dialog').showModal();
}
async function fetchInfo() {
  const id = parseYouTubeUrl($('video-url').value);
  if (!id) { $('url-status').textContent = 'Hãy nhập link video YouTube hợp lệ.'; return; }
  const version = ++fetchVersion;
  $('url-status').textContent = 'Đang lấy thông tin từ YouTube…';
  try {
    const response = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id));
    if (!response.ok) throw new Error('unavailable');
    const info = await response.json();
    if (version !== fetchVersion || parseYouTubeUrl($('video-url').value) !== id) return;
    if (!$('video-title').value) $('video-title').value = info.title || '';
    if (!$('video-artist').value) $('video-artist').value = info.author_name || '';
    $('url-status').textContent = 'Đã lấy thông tin. Bạn có thể chỉnh sửa trước khi lưu.';
  } catch {
    if (version === fetchVersion) $('url-status').textContent = 'Không lấy được thông tin tự động. Bạn có thể nhập tên và nghệ sĩ.';
  }
}
$('fetch-info').onclick = fetchInfo;
$('video-url').addEventListener('input', () => {
  fetchVersion++;
  if (parseYouTubeUrl($('video-url').value) && !$('video-title').value && !editingId) fetchInfo();
});
$('video-form').onsubmit = e => {
  e.preventDefault();
  const id = parseYouTubeUrl($('video-url').value);
  if (!id) { $('url-status').textContent = 'Link YouTube chưa hợp lệ.'; return; }
  const title = $('video-title').value.trim();
  if (!title) return;
  if (videoById(id) && editingId !== id) {
    $('url-status').textContent = 'Video đã có trong thư viện. Hãy chỉnh sửa video hiện có.';
    return;
  }
  const values = { title, artist:$('video-artist').value.trim(), categoryIds:selectedOptions() };
  const existing = editingId && videoById(editingId);
  if (existing && normalize(existing.artist) !== normalize(values.artist)) {
    const previousArtist = library.categories.find(c => c.type === 'artist' && normalize(c.name) === normalize(existing.artist));
    if (previousArtist) values.categoryIds = values.categoryIds.filter(id => id !== previousArtist.id);
  }
  if (existing) Object.assign(existing, values, { id });
  else library.videos.unshift({ id, ...values, favorite:false, plays:0, addedAt:Date.now() });
  attachArtist(library, existing || videoById(id));
  pruneEmptyCollections(library);
  persist();
  $('video-dialog').close();
  render();
  toast(existing ? 'Đã cập nhật video.' : 'Đã lưu video vào thư viện.');
};
$('remove-video').onclick = () => {
  if (!editingId || !confirm('Xóa video này khỏi thư viện?')) return;
  const index = library.videos.findIndex(v => v.id === editingId);
  if (index < 0) return;
  library.videos.splice(index, 1);
  pruneEmptyCollections(library);
  queue = queue.filter(id => id !== editingId);
  if (currentId === editingId) {
    stop();
    currentId = null;
    $('dock').hidden = true;
    updatePlay(false);
  }
  persist();
  $('video-dialog').close();
  render();
  toast('Đã xóa video khỏi thư viện.');
};
function openCategory(mode = 'group', parent = null) {
  categoryMode = mode;
  categoryParent = parent;
  $('category-form').reset();
  const groups = getGroups(library);
  const group = groups.find(g => g.id === parent);
  $('category-dialog-title').textContent = mode === 'group' ? 'Tạo nhóm lớn' :
    (group ? childLabel(group) : 'Thêm mục con');
  $('parent-field').hidden = mode !== 'video';
  $('category-parent').innerHTML = groups.map(g => '<option value="' + esc(g.id) + '">' + esc(g.name) + '</option>').join('');
  if (parent) $('category-parent').value = parent;
  $('category-dialog').showModal();
}
$('category-form').onsubmit = e => {
  e.preventDefault();
  const name = $('category-name').value.trim();
  if (!name) return;
  const groups = getGroups(library);
  const parent = categoryMode === 'video' ? $('category-parent').value : categoryParent;
  const group = groups.find(g => g.id === parent);
  if (categoryMode !== 'group' && !group) return;
  const siblings = categoryMode === 'group' ? groups : childrenOf(library, parent);
  if (siblings.some(c => normalize(c.name) === normalize(name))) {
    toast('Mục này đã tồn tại.'); return;
  }
  const id = makeId();
  const selected = selectedOptions();
  if (categoryMode === 'group') library.groups.push({ id, name, type:'custom' });
  else {
    library.categories.push({ id, name, type:group.type, groupId:group.id });
    expandedGroups.add(group.id);
  }
  if (categoryMode === 'group') expandedGroups.add(id);
  persist();
  $('category-dialog').close();
  if (categoryMode === 'video') options([...selected, id]);
  render();
  toast(categoryMode === 'group' ? 'Đã tạo nhóm lớn.' : 'Đã thêm mục con.');
};
$('new-category').onclick = () => openCategory('group');
$('inline-category').onclick = () => openCategory('video');
$('add-video').onclick = () => openVideo();
$('open-menu').onclick = () => { document.body.classList.add('menu-open'); $('scrim').hidden = false; };
$('close-menu').onclick = closeMenu;
$('scrim').onclick = closeMenu;
$('export-library').onclick = () => {
  const blob = new Blob([JSON.stringify(library, null, 2)], { type:'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'musicplay-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('import-library').onclick = () => $('backup-file').click();
$('backup-file').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.version !== 1 || !Array.isArray(data.videos) || !Array.isArray(data.categories)) throw new Error();
    const validTypes = ['playlist','genre','artist','custom'];
    const categories = data.categories.filter(c => c && typeof c.id === 'string' &&
      typeof c.name === 'string' && validTypes.includes(c.type));
    const videos = data.videos.filter(v => v && /^[a-zA-Z0-9_-]{11}$/.test(v.id) &&
      typeof v.title === 'string');
    const groups = Array.isArray(data.groups) ? data.groups.filter(g => g && typeof g.id === 'string' &&
      typeof g.name === 'string') : [];
    if (!categories.length && !videos.length && !groups.length) throw new Error();
    const groupIds = new Map();
    for (const g of groups) {
      const existing = getGroups(library).find(item => item.id === g.id || normalize(item.name) === normalize(g.name));
      const id = existing?.id || makeId();
      groupIds.set(g.id, id);
      if (!existing) library.groups.push({ id, name:g.name.slice(0,60), type:'custom' });
    }
    const categoryIds = new Map();
    for (const c of categories) {
      const parent = groupIds.get(c.groupId) || (['artist','genre','playlist'].includes(c.groupId) ? c.groupId : c.type);
      const existing = library.categories.find(item => item.id === c.id ||
        (parentOf(item) === parent && normalize(item.name) === normalize(c.name)));
      const id = existing?.id || makeId();
      categoryIds.set(c.id, id);
      if (!existing) library.categories.push({ id, name:c.name.slice(0,60), type:c.type,
        ...(parent !== c.type ? { groupId:parent } : {}) });
    }
    let added = 0;
    for (const v of videos) {
      if (videoById(v.id)) continue;
      library.videos.push({
        id:v.id, title:v.title.slice(0,160), artist:String(v.artist || '').slice(0,100),
        categoryIds:Array.isArray(v.categoryIds) ? v.categoryIds.map(id => categoryIds.get(id)).filter(Boolean) : [],
        favorite:Boolean(v.favorite), plays:Number.isFinite(v.plays) ? Math.max(0, v.plays) : 0,
        addedAt:Number.isFinite(v.addedAt) ? v.addedAt : Date.now()
      });
      added++;
    }
    ensureCollections(library);
    pruneEmptyCollections(library);
    persist();
    render();
    toast('Đã nhập sao lưu, thêm ' + added + ' video mới.');
  } catch {
    toast('Tệp sao lưu không hợp lệ.');
  } finally {
    e.target.value = '';
  }
};
document.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button) return;
  const d = button.dataset;
  if (d.close) { $(d.close).close(); return; }
  if (d.group) {
    if (expandedGroups.has(d.group)) { expandedGroups.delete(d.group); groupQueries.delete(d.group); }
    else expandedGroups.add(d.group);
    renderNav();
    [...$('category-nav').querySelectorAll('[data-group]')].find(el => el.dataset.group === d.group)?.focus();
    return;
  }
  if (d.child) { openCategory('child', d.child); return; }
  if (d.view) { navigate(d.view); return; }
  if (d.play) { selectVideo(d.play); return; }
  if (d.favorite) {
    toggleFavorite(d.favorite);
    return;
  }
  if (d.edit) { openVideo(d.edit); return; }
  if (d.action === 'add') openVideo();
});
$('search').addEventListener('input', e => {
  query = e.target.value.trim();
  render();
});
$('search-form').onsubmit = e => { e.preventDefault(); query = $('search').value.trim(); render(); };
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY || storageFailed) return;
  const saved = parseSavedLibrary(event.newValue);
  if (!saved) return;
  const layout = library.layout;
  for (const key of Object.keys(library)) delete library[key];
  Object.assign(library, saved);
  if (layout) {
    for (const key of Object.keys(layout)) delete layout[key];
    Object.assign(layout, saved.layout || {});
    library.layout = layout;
  }
  ensureCollections(library);
  pruneEmptyCollections(library);
  queue = queue.filter(id => videoById(id));
  if (currentId && !videoById(currentId)) {
    stop();
    currentId = null;
    $('dock').hidden = true;
    updatePlay(false);
  } else if (currentId) {
    $('dock-title').textContent = videoById(currentId).title;
    $('dock-artist').textContent = videoById(currentId).artist || 'YouTube';
  }
  $('auto-next').checked = library.autoNext !== false;
  applyTheme();
  updateDockFavorite();
  render();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMenu();
  if (currentId && !document.querySelector('dialog[open]') &&
      !['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement?.tagName)) {
    if (e.key === ' ') { e.preventDefault(); toggle(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
  }
  if (e.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName) && !document.querySelector('dialog[open]')) {
    e.preventDefault(); $('search').focus();
  }
});
for (const [id, name] of Object.entries({
  'close-menu':'close','open-menu':'menu','search-icon':'search','theme-icon':'theme',
  'add-icon':'plus','new-category':'plus','prev':'prev','next':'next','stop':'close',
  'dock-favorite':'heart'
})) $(id).innerHTML = icon(name);
document.querySelectorAll('.icon-btn[data-close]').forEach(el => { el.innerHTML = icon('close'); });
updatePlay(false);
applyTheme();
const migratedCollections = ensureCollections(library);
const prunedCollections = pruneEmptyCollections(library);
if (migratedCollections || prunedCollections) persist();
updateDockFavorite();
initPlayerLayout(library, persist);
render();
