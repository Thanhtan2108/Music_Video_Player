(function () {
  var key = 'musicplay.theme';
  var mode = 'system';
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function valid(value) {
    return value === 'system' || value === 'light' || value === 'dark';
  }
  try {
    var saved = localStorage.getItem(key);
    if (!valid(saved)) {
      var library = JSON.parse(localStorage.getItem('musicplay.library.v1') || '{}');
      saved = library.theme;
    }
    if (valid(saved)) mode = saved;
  } catch (error) {}
  function render() {
    var resolved = mode === 'system' ? (media && media.matches ? 'light' : 'dark') : mode;
    document.documentElement.setAttribute('data-theme', resolved);
    var select = document.getElementById('theme');
    if (select) select.value = mode;
  }
  function set(value) {
    if (!valid(value)) return;
    if (value === mode) { render(); return; }
    mode = value;
    render();
    try { localStorage.setItem(key, mode); } catch (error) {}
    var event = document.createEvent('Event');
    event.initEvent('musicplaythemechange', false, false);
    document.dispatchEvent(event);
  }
  window.MusicPlayTheme = { get: function () { return mode; }, set: set };
  render();
  function handleSelection(event) {
    if (event.target && event.target.id === 'theme') set(event.target.value);
  }
  document.addEventListener('input', handleSelection, true);
  document.addEventListener('change', handleSelection, true);
  document.addEventListener('DOMContentLoaded', render);
  if (media) {
    if (media.addEventListener) media.addEventListener('change', render);
    else if (media.addListener) media.addListener(render);
  }
  window.addEventListener('storage', function (event) {
    if (event.key === key && valid(event.newValue)) {
      mode = event.newValue;
      render();
    }
  });
}());
