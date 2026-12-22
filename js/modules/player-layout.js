export function initPlayerLayout(library, save) {
  const get = id => document.getElementById(id);
  const dock = get('dock');
  const workspace = document.querySelector('.workspace');
  const layout = library.layout || (library.layout = {});
  const root = document.documentElement;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  workspace.appendChild(dock);
  function size() {
    root.style.setProperty('--dock-width', layout.dockWidth ? layout.dockWidth + 'px' : '100%');
    root.style.setProperty('--dock-height', (layout.dockHeight || 68) + 'px');
    if (layout.sidebarWidth) root.style.setProperty('--sidebar-size', clamp(layout.sidebarWidth, 170, 420) + 'px');
  }
  delete layout.playerAtTop;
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
    layout.dockHeight = clamp(height - dy, 52, 120); size();
  }, () => {});
  handle.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (['ArrowLeft','ArrowRight'].includes(event.key)) {
      layout.dockWidth = clamp(dock.offsetWidth + (event.key === 'ArrowRight' ? 20 : -20), Math.min(280, workspace.clientWidth), workspace.clientWidth);
    } else {
      layout.dockHeight = clamp((layout.dockHeight || 68) + (event.key === 'ArrowUp' ? 8 : -8), 52, 120);
    }
    size(); save();
  });
}
