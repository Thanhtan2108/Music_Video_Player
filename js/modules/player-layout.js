export function initPlayerLayout(library, save) {
  const get = id => document.getElementById(id);
  const dock = get('dock');
  const workspace = document.querySelector('.workspace');
  const layout = library.layout || (library.layout = {});
  const root = document.documentElement;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  workspace.appendChild(dock);
  delete layout.playerAtTop;
  delete layout.dockWidth;
  delete layout.dockLeft;
  function size() {
    const maxHeight = Math.max(200, Math.min(600, innerHeight * .60));
    root.style.setProperty('--player-height', clamp(layout.playerHeight || 240, 200, maxHeight) + 'px');
    if (layout.sidebarWidth) root.style.setProperty('--sidebar-size', clamp(layout.sidebarWidth, 170, 420) + 'px');
  }
  function drag(element, begin, move) {
    let pointer;
    element.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, data:begin() };
      element.setPointerCapture(event.pointerId);
      document.body.classList.add('resizing');
    });
    element.addEventListener('pointermove', event => {
      if (!pointer || event.pointerId !== pointer.id) return;
      move(pointer.data, event.clientX - pointer.x, event.clientY - pointer.y);
      size();
    });
    const end = event => {
      if (!pointer || event.pointerId !== pointer.id) return;
      pointer = null;
      document.body.classList.remove('resizing');
      save();
    };
    element.addEventListener('pointerup', end);
    element.addEventListener('pointercancel', end);
    element.addEventListener('lostpointercapture', end);
  }
  drag(get('sidebar-resize'), () => get('sidebar').offsetWidth, (width, dx) => {
    layout.sidebarWidth = clamp(width + dx, 170, Math.min(420, innerWidth - 24));
  });
  const edge = get('dock-edge');
  const maxHeight = () => Math.max(200, Math.min(600, innerHeight * .60));
  drag(edge, () => layout.playerHeight || 240, (height, dx, dy) => {
    layout.playerHeight = clamp(height - dy, 200, maxHeight());
  });
  edge.addEventListener('keydown', event => {
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    layout.playerHeight = clamp((layout.playerHeight || 240) + (event.key === 'ArrowUp' ? 16 : -16), 200, maxHeight());
    size(); save();
  });
  size();
  window.addEventListener('resize', size);
}
