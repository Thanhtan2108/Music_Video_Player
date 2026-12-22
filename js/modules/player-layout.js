export function initPlayerLayout(library, save) {
  const get = id => document.getElementById(id);
  const dock = get('dock');
  const workspace = document.querySelector('.workspace');
  const layout = library.layout || (library.layout = {});
  const root = document.documentElement;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  workspace.appendChild(dock);
  delete layout.playerAtTop;
  function bounds() {
    const available = workspace.clientWidth;
    const width = clamp(layout.dockWidth || available, Math.min(260, available), available);
    const left = clamp(layout.dockLeft || 0, 0, available - width);
    return { available, width, left };
  }
  function size() {
    const { width, left } = bounds();
    root.style.setProperty('--dock-width', width + 'px');
    root.style.setProperty('--dock-left', left + 'px');
    root.style.setProperty('--player-height', clamp(layout.playerHeight || 240, 200, Math.max(200, innerHeight * .45)) + 'px');
    if (layout.sidebarWidth) root.style.setProperty('--sidebar-size', clamp(layout.sidebarWidth, 170, 420) + 'px');
  }
  function drag(element, begin, move) {
    let pointer;
    element.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, data:begin() };
      element.setPointerCapture(event.pointerId);
    });
    element.addEventListener('pointermove', event => {
      if (!pointer || event.pointerId !== pointer.id) return;
      move(pointer.data, event.clientX - pointer.x, event.clientY - pointer.y);
      size();
    });
    const end = event => {
      if (!pointer || event.pointerId !== pointer.id) return;
      pointer = null;
      save();
    };
    element.addEventListener('pointerup', end);
    element.addEventListener('pointercancel', end);
    element.addEventListener('lostpointercapture', end);
  }
  drag(get('sidebar-resize'), () => get('sidebar').offsetWidth, (width, dx) => {
    layout.sidebarWidth = clamp(width + dx, 170, Math.min(420, innerWidth - 24));
  });
  drag(get('dock-move'), bounds, (start, dx) => {
    layout.dockLeft = clamp(start.left + dx, 0, start.available - start.width);
  });
  drag(get('dock-size'), () => ({ ...bounds(), height:layout.playerHeight || 240 }), (start, dx, dy) => {
    layout.dockWidth = clamp(start.width + dx, Math.min(260, start.available), start.available - start.left);
    layout.dockLeft = start.left;
    layout.playerHeight = clamp(start.height - dy, 200, Math.max(200, innerHeight * .45));
  });
  get('dock-move').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const { available, width, left } = bounds();
    layout.dockLeft = clamp(left + (event.key === 'ArrowRight' ? 20 : -20), 0, available - width);
    size(); save();
  });
  get('dock-size').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const { available, width, left } = bounds();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
      layout.dockWidth = clamp(width + (event.key === 'ArrowRight' ? 20 : -20), Math.min(260, available), available - left);
    else layout.playerHeight = clamp((layout.playerHeight || 240) + (event.key === 'ArrowUp' ? 10 : -10), 200, Math.max(200, innerHeight * .45));
    size(); save();
  });
  size();
  window.addEventListener('resize', size);
}
