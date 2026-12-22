export function initPlayerLayout(library, save) {
  const get = id => document.getElementById(id);
  const dock = get('dock');
  const workspace = document.querySelector('.workspace');
  const content = get('content');
  const layout = library.layout || (library.layout = {});
  const root = document.documentElement;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  workspace.appendChild(dock);
  function place(top) {
    workspace.insertBefore(dock, top ? content : null);
    layout.playerAtTop = top;
  }
  function size() {
    root.style.setProperty('--dock-width', layout.dockWidth ? layout.dockWidth + 'px' : '100%');
    root.style.setProperty('--dock-height', (layout.dockHeight || 68) + 'px');
    if (layout.sidebarWidth) root.style.setProperty('--sidebar-size', clamp(layout.sidebarWidth, 170, 420) + 'px');
  }
  place(Boolean(layout.playerAtTop));
  size();
  function drag(element, move, finish) {
    let start;
    element.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      start = { x:event.clientX, y:event.clientY };
      element.setPointerCapture(event.pointerId);
    });
    element.addEventListener('pointermove', event => {
      if (start) move(event.clientX - start.x, event.clientY - start.y);
    });
    const end = () => { if (start) { start = null; finish(); save(); } };
    element.addEventListener('pointerup', end);
    element.addEventListener('pointercancel', end);
    element.addEventListener('lostpointercapture', end);
  }
  let sideStart;
  const side = get('sidebar-resize');
  side.addEventListener('pointerdown', () => { sideStart = get('sidebar').offsetWidth; });
  drag(side, dx => {
    layout.sidebarWidth = clamp(sideStart + dx, 170, Math.min(420, innerWidth - 24)); size();
  }, () => {});
  let width, height;
  const handle = get('dock-size');
  handle.addEventListener('pointerdown', () => {
    width = dock.offsetWidth; height = dock.querySelector('.dock-row').offsetHeight;
  });
  drag(handle, (dx, dy) => {
    layout.dockWidth = clamp(width + dx, Math.min(280, workspace.clientWidth), workspace.clientWidth);
    layout.dockHeight = clamp(height + dy, 52, 120); size();
  }, () => {});
  let vertical = 0;
  drag(get('dock-resize'), (_, dy) => { vertical = dy; }, () => {
    if (Math.abs(vertical) > 30) place(vertical < 0);
    vertical = 0;
  });
  get('dock-resize').addEventListener('keydown', event => {
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault(); place(event.key === 'ArrowUp'); save();
  });
  handle.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    layout.dockWidth = clamp(dock.offsetWidth + (event.key === 'ArrowRight' ? 20 : -20), Math.min(280, workspace.clientWidth), workspace.clientWidth);
    size(); save();
  });
}
