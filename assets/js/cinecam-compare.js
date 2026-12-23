/* CineCamera vs RVR comparison slider on the landing page.
 * Markup and styles live in index.html. Images are made from real RVR recordings, see assets/cinecam/.
 */
(function () {
  'use strict';

  var root = document.getElementById('cinecam-compare');
  if (!root) return;

  var tabs = Array.prototype.slice.call(root.querySelectorAll('[role=tab]'));
  var shots = Array.prototype.slice.call(root.querySelectorAll('.cc-shot'));
  var range = root.querySelector('.cc-range');
  var view = root.querySelector('.cc-view');
  var codeBtn = root.querySelector('.cg-codebtn');
  var code = root.querySelector('.cg-code');
  var dragged = false;

  function track(type, id) {
    if (typeof gtag === 'function') gtag('event', 'select_content', { content_type: type, item_id: id });
  }

  function select(i, focus) {
    tabs.forEach(function (t, n) {
      var on = n === i;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      shots[n].hidden = !on;
    });
    if (focus) tabs[i].focus();
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(i); track('cinecam_shot', t.dataset.shot); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); select((i + d + tabs.length) % tabs.length, true); }
    });
  });

  function update() { view.style.setProperty('--x', range.value + '%'); }
  range.addEventListener('input', function () {
    update();
    if (!dragged) { dragged = true; track('cinecam_slider', 'drag'); }
  });
  update();

  codeBtn.addEventListener('click', function () {
    code.hidden = !code.hidden;
    codeBtn.textContent = code.hidden ? 'Show C++' : 'Hide C++';
    codeBtn.setAttribute('aria-expanded', String(!code.hidden));
  });

  root.querySelector('.cg-incl').addEventListener('click', function () { track('pricing_link', 'whats_included'); });
})();
