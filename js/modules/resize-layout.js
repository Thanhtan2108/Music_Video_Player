// Layout preferences are stored with the local library.
export function initResizableLayout(library, save) {
  const root = document.documentElement;
  const sidebar = document.getElementById('sidebar');
  const dock = document.getElementById('dock');
  const panel = document.getElementById('video-panel');
  const sideHandle = document.getElementById('sidebar-resize');
  const widthHandle = document.getElementById('video-resize');
  const heightHandle = document.getElementById('dock-resize');
  const layout = library.layout || (library.layout = {});
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const mobile = () => matchMedia('(max-width: 760px)').matches;
  const sideMax = () => Math.max(170, Math.min(420, innerWidth - (mobile() ? 32 : 360)));
  const videoMax = () => {
    const available = dock.clientWidth || (innerWidth - (mobile() ? 0 : sidebar.offsetWidth));
    return Math.max(80, Math.min(available - 32, (innerHeight - 120) * 16 / 9));
  };
  const videoMin = () => Math.min(200, videoMax());
  function setSide(width) {
    const value = Math.round(clamp(width, 170, sideMax()));
    root.style.setProperty('--sidebar-size', value + 'px');
    sideHandle.setAttribute('aria-valuemin', '170');
    sideHandle.setAttribute('aria-valuemax', String(Math.round(sideMax())));
    sideHandle.setAttribute('aria-valuenow', String(value));
    return value;
  }
  function setVideo(width) {
    const value = Math.round(clamp(width, videoMin(), videoMax()));
    root.style.setProperty('--video-width', value + 'px');
    for (const handle of [widthHandle, heightHandle]) {
      const factor = handle === heightHandle ? 9 / 16 : 1;
      handle.setAttribute('aria-valuemin', String(Math.round(videoMin() * factor)));
      handle.setAttribute('aria-valuemax', String(Math.round(videoMax() * factor)));
      handle.setAttribute('aria-valuenow', String(Math.round(value * factor)));
    }
    return value;
  }
  function restore() {
    if (Number.isFinite(layout.sidebarWidth)) setSide(layout.sidebarWidth);
    else {
      root.style.removeProperty('--sidebar-size');
      sideHandle.setAttribute('aria-valuemin', '170');
      sideHandle.setAttribute('aria-valuemax', String(Math.round(sideMax())));
      sideHandle.setAttribute('aria-valuenow', String(sidebar.offsetWidth));
    }
    if (Number.isFinite(layout.videoWidth)) setVideo(layout.videoWidth);
    else setVideo(460);
  }
  function bind(handle, axis, measure, update, remember, keyStep) {
    let drag = null;
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      drag = { id:event.pointerId, x:event.clientX, y:event.clientY, size:measure(), value:null };
      handle.setPointerCapture(event.pointerId);
      document.body.classList.add('resizing', 'resize-' + axis);
    });
    handle.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const delta = axis === 'y' ? (drag.y - event.clientY) * 16 / 9 :
        (event.clientX - drag.x) * (handle === widthHandle ? 2 : 1);
      drag.value = update(drag.size + delta);
    });
    function finish(event) {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.value !== null) { remember(drag.value); save(); }
      drag = null;
      document.body.classList.remove('resizing', 'resize-x', 'resize-y');
    }
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
    handle.addEventListener('lostpointercapture', finish);
    handle.addEventListener('keydown', event => {
      const direction = keyStep[event.key];
      if (!direction) return;
      event.preventDefault();
      const value = update(measure() + direction * (axis === 'y' ? 32 : 18));
      remember(value);
      save();
    });
  }
  const measureVideo = () => panel.getBoundingClientRect().width ||
    parseFloat(getComputedStyle(root).getPropertyValue('--video-width')) || 460;
  bind(sideHandle, 'x', () => sidebar.offsetWidth, setSide, value => { layout.sidebarWidth = value; },
    { ArrowLeft:-1, ArrowRight:1 });
  bind(widthHandle, 'x', measureVideo, setVideo, value => { layout.videoWidth = value; },
    { ArrowLeft:-1, ArrowRight:1 });
  bind(heightHandle, 'y', measureVideo, setVideo, value => { layout.videoWidth = value; },
    { ArrowDown:-1, ArrowUp:1 });
  restore();
  window.addEventListener('resize', restore);
  // Recalculate bounds after the player becomes visible.
  new MutationObserver(() => {
    if (!dock.hidden && !panel.hidden) setVideo(layout.videoWidth || 460);
  }).observe(dock, { attributes:true, attributeFilter:['hidden'], subtree:true });
}
