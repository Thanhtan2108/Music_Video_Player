// A single YouTube player is reused for every track.
let player = null;
let ready = false;
let creating = false;
let requestedId = null;
let apiPromise = null;
let onEnded = () => {};
let onState = () => {};
let onError = () => {};
let onBlocked = () => {};
let startTimer;

function clearStartTimer() {
  clearTimeout(startTimer);
}
function watchStart() {
  clearStartTimer();
  startTimer = setTimeout(() => {
    if (requestedId && ready && player && ![1, 3].includes(player.getPlayerState())) onBlocked();
  }, 5000);
}

export function preloadPlayer() {
  api().catch(() => {});
}

function api() {
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = resolve;
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      apiPromise = null;
      script.remove();
      reject(new Error('Không tải được YouTube Player.'));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

export function configurePlayer(callbacks) {
  onEnded = callbacks.ended;
  onState = callbacks.state;
  onError = callbacks.error;
  onBlocked = callbacks.blocked || (() => {});
}
export async function playId(id) {
  requestedId = id;
  if (ready && player) {
    player.loadVideoById(id);
    watchStart();
    return;
  }
  if (creating) return;
  creating = true;
  try {
    await api();
    if (player) {
      creating = false;
      return;
    }
    const initialId = requestedId;
    player = new window.YT.Player('youtube-player', {
      videoId: requestedId,
      width: '100%', height: '100%',
      playerVars: { autoplay: 0, playsinline: 1, origin: location.origin },
      events: {
        onReady: () => {
          ready = true;
          creating = false;
          if (!requestedId) player.stopVideo();
          else {
            if (requestedId !== initialId) player.loadVideoById(requestedId);
            else player.playVideo();
            watchStart();
          }
        },
        onStateChange: event => {
          if (event.data === 1 || event.data === 0) clearStartTimer();
          onState(event.data === 1);
          if (event.data === 0) onEnded();
        },
        onAutoplayBlocked: () => { clearStartTimer(); onBlocked(); },
        onError: event => { clearStartTimer(); onError(event.data); }
      }
    });
  } catch (error) {
    creating = false;
    onError(error.message);
  }
}
// Call directly from a click/tap handler so the browser can recognize the gesture.
export function startPlayback() {
  if (!ready || !player) return false;
  player.playVideo();
  watchStart();
  return true;
}
export function toggle() {
  if (!ready || !player) return false;
  if (player.getPlayerState() === 1) { clearStartTimer(); player.pauseVideo(); }
  else startPlayback();
  return true;
}
export function stop() {
  clearStartTimer();
  requestedId = null;
  if (ready && player) player.stopVideo();
}
