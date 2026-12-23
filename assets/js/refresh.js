// Home reel and hover clips. No library; everything works as plain links without it.
(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
  var root = (document.currentScript.src || '').replace(/js\/refresh\.js.*$/, 'previews/');

  function clip(name) {
    var v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'none';
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    v.poster = root + name + '.webp'; v.src = root + name + '.mp4';
    return v;
  }

  // Home: one clip after another; hover or focus a project to jump to it
  var hero = document.querySelector('[data-reel]');
  if (hero) {
    var stage = hero.querySelector('.reel-stage'), items = [].slice.call(document.querySelectorAll('.reel-item'));
    var label = hero.querySelector('.reel-now span'), toggle = hero.querySelector('.reel-toggle');
    var page = document.querySelector('.home-page'), layers = [], on = -1, paused = calm, visible = true;
    var run = function () { var v = layers[on]; if (!v) return; if (paused || !visible) v.pause(); else v.play().catch(function () {}); };
    var show = function (i) {
      if (i === on) return;
      if (layers[on]) { layers[on].pause(); layers[on].classList.remove('is-on'); items[on].classList.remove('is-on'); }
      on = i;
      if (!layers[i]) {
        var v = layers[i] = clip(items[i].dataset.clip);
        v.addEventListener('ended', function () { show((on + 1) % items.length); });
        v.addEventListener('timeupdate', function () { items[i].style.setProperty('--p', v.currentTime / v.duration || 0); });
        stage.appendChild(v); v.offsetWidth; // paint once at opacity 0 so the fade runs
      }
      layers[i].currentTime = 0;
      layers[i].classList.add('is-on'); items[i].classList.add('is-on');
      label.textContent = items[i].querySelector('b').textContent;
      page.style.setProperty('--amb', items[i].dataset.amb);
      run();
    };
    items.forEach(function (a, i) {
      a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(i); });
      a.addEventListener('focus', function () { show(i); });
    });
    var mark = function () { toggle.setAttribute('aria-pressed', paused); toggle.setAttribute('aria-label', paused ? 'Play the clips' : 'Pause the clips'); };
    toggle.addEventListener('click', function () { paused = !paused; mark(); run(); });
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; run(); }).observe(hero);
    toggle.hidden = false; mark(); show(0);
  }

  // Cards with data-clip on the cover: play while hovered or focused
  if (!calm && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.has-clip[data-clip]').forEach(function (box) {
      var link = box.closest('a') || box, v;
      var go = function () { if (!v) { v = clip(box.dataset.clip); v.loop = true; box.appendChild(v); } v.play().then(function () { box.classList.add('is-playing'); }, function () {}); };
      var stop = function () { if (v) { v.pause(); box.classList.remove('is-playing'); } };
      link.addEventListener('pointerenter', go); link.addEventListener('pointerleave', stop);
      link.addEventListener('focus', go); link.addEventListener('blur', stop);
    });
  }
})();
