/* Dogfight clip on the landing page: loads and plays only while on screen. */
(function () {
  'use strict';

  var root = document.getElementById('autocam');
  if (!root) return;

  var view = root.querySelector('.ac-view');
  var video = root.querySelector('video');
  var button = root.querySelector('.ac-toggle');
  var wanted = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var visible = false;

  function sync() {
    if (wanted && visible) {
      if (!video.getAttribute('src')) {
        video.src = '/assets/autocam/dogfight-' + (view.clientWidth * (window.devicePixelRatio || 1) > 800 ? '720' : '360') + '.mp4';
      }
      var p = video.play();
      if (p) p.catch(function () {});
    } else {
      video.pause();
    }
  }

  function paint() {
    view.classList.toggle('playing', !video.paused);
    button.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video');
  }

  video.addEventListener('play', paint);
  video.addEventListener('pause', paint);
  button.addEventListener('click', function () {
    wanted = video.paused;
    visible = true;
    sync();
    if (typeof gtag === 'function') gtag('event', 'select_content', { content_type: 'autocam', item_id: wanted ? 'play' : 'pause' });
  });

  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  }, { threshold: 0.35 }).observe(view);

})();
