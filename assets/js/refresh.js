// Home reel, hover clips, section links, picture viewer. No library; every link works without it.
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

  var main = document.getElementById('main'), menu = document.querySelector('.side-menu');

  // Long project pages: list the sections in the sidebar and mark the one being read
  var heads = main && document.querySelector('.case-study') ? [].filter.call(main.querySelectorAll('h2'), function (h) { return h.checkVisibility ? h.checkVisibility() : h.offsetParent; }) : [];
  if (heads.length > 3) {
    var toc = document.createElement('nav'), links = [];
    toc.className = 'toc'; toc.setAttribute('aria-label', 'On this page');
    toc.innerHTML = '<p>On this page</p>';
    heads.forEach(function (h, i) {
      if (!h.id) h.id = 'part-' + (i + 1);
      var a = document.createElement('a');
      a.href = '#' + h.id; a.textContent = h.textContent.trim();
      toc.appendChild(a); links.push(a);
    });
    menu.querySelector('.menu-items-wrapper').appendChild(toc);
    menu.classList.add('has-toc');
    var queued = false, mark2 = function () {
      queued = false;
      var line = innerHeight * .35, at = 0;
      heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < line) at = i; });
      var box = main.scrollHeight > main.clientHeight + 4 ? main : main.parentNode;
      if (box.scrollTop + box.clientHeight > box.scrollHeight - 8) at = heads.length - 1;
      links.forEach(function (a, i) { if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      var side = toc.parentNode; side.scrollTop = at ? links[at].offsetTop - side.offsetTop - side.clientHeight / 2 : 0;
    };
    addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(mark2); } }, { capture: true, passive: true });
    mark2();
  }

  // Pictures in project pages open full size in place; without script the links open the file
  if (main && window.HTMLDialogElement) {
    main.querySelectorAll('.case-study :is(.case-gallery, figure) img').forEach(function (img) {
      if (img.closest('a')) return;
      var a = document.createElement('a');
      a.href = img.currentSrc || img.src; img.before(a); a.append(img);
    });
    var shots = [].filter.call(main.querySelectorAll('.case-study a'), function (a) { return a.querySelector('img') && /\.(png|webp|jpe?g)$/i.test(a.pathname); });
    if (shots.length) {
      var box2 = document.createElement('dialog'), now = 0;
      box2.className = 'viewer'; box2.setAttribute('aria-label', 'Picture viewer');
      box2.innerHTML = '<img alt=""><p aria-live="polite"></p><div><button type="button" data-go="-1">Previous</button><button type="button" data-go="1">Next</button><button type="button" data-go="0">Close</button></div>';
      document.body.append(box2);
      var open = function (i) {
        now = (i + shots.length) % shots.length;
        var a = shots[now], small = a.querySelector('img'), fig = a.closest('figure'), cap = fig && fig.querySelector('figcaption');
        box2.firstChild.src = a.href; box2.firstChild.alt = small.alt;
        box2.querySelector('p').textContent = (cap ? cap.textContent.trim() : small.alt) + '  (' + (now + 1) + ' of ' + shots.length + ')';
        if (!box2.open) box2.showModal();
      };
      shots.forEach(function (a, i) {
        a.classList.add('zoom');
        a.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open(i); });
      });
      box2.addEventListener('click', function (e) {
        var go = e.target.dataset.go;
        if (e.target === box2 || go === '0') box2.close(); else if (go) open(now + +go);
      });
      box2.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') open(now + 1); if (e.key === 'ArrowLeft') open(now - 1); });
      box2.addEventListener('close', function () { shots[now].focus(); });
    }
  }

  // A project's cover grows into the header of its page (browsers without page transitions just load it)
  var named, art = document.querySelector('.hero-art');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.portfolio-item, a.reel-item, a.next-link');
    if (!a) return;
    if (named) named.style.viewTransitionName = '';
    if (art) art.style.viewTransitionName = 'none';
    named = a.matches('.reel-item') ? document.querySelector('.reel-stage') : a.querySelector('.tile-art, img');
    if (named) named.style.viewTransitionName = 'project-art';
  });

  // Filters say how many projects they hold
  document.querySelectorAll('.nav-item[data-filter]').forEach(function (b) {
    var k = b.dataset.filter, n = document.querySelectorAll('.collection-item' + (k === 'all' ? '' : '[data-category~="' + k + '"]')).length;
    b.insertAdjacentHTML('beforeend', ' <span class="n">' + n + '</span>');
  });

  // The phone menu icon works from the keyboard and says whether the menu is open
  var btn = document.querySelector('.mobile-menu-icon-wrapper');
  if (btn && menu) {
    btn.setAttribute('role', 'button'); btn.tabIndex = 0; btn.setAttribute('aria-label', 'Menu');
    btn.querySelectorAll('img').forEach(function (i) { i.alt = ''; });
    var press = function () { btn.click(); };
    var state = function () { btn.setAttribute('aria-expanded', menu.classList.contains('menu-open')); };
    btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('menu-open')) { press(); btn.focus(); } });
    new MutationObserver(state).observe(menu, { attributes: true, attributeFilter: ['class'] }); state();
  }

  // Contact: copy the address
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    if (!navigator.clipboard) return;
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(b.dataset.copy).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 2000); });
    });
  });
})();
