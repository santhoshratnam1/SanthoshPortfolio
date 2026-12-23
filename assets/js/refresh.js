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
    toc.innerHTML = '<p>On this page</p><i aria-hidden="true"></i>';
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
      toc.style.setProperty('--y', links[at].offsetTop + 'px'); toc.style.setProperty('--h', links[at].offsetHeight);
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

  // Jump to a moment: seeks the clip above; without script the links open the file at that second
  document.querySelectorAll('.moments').forEach(function (nav) {
    var v = nav.previousElementSibling, marks = [].slice.call(nav.children);
    if (!v || v.tagName !== 'VIDEO') return;
    nav.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      v.currentTime = +a.dataset.t; v.play().catch(function () {});
      if (v.getBoundingClientRect().top < 0) v.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    });
    v.addEventListener('timeupdate', function () {
      var at = -1; marks.forEach(function (a, i) { if (v.currentTime >= a.dataset.t - .05) at = i; });
      marks.forEach(function (a, i) { if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    });
  });

  // FIVE: make the call yourself, then the real footage answers
  document.querySelectorAll('[data-call]').forEach(function (box) {
    var img = box.querySelector('img'), text = box.querySelector('.call-text'), row = box.querySelector('.call-buttons'), film, late;
    var STEPS = [
      { pic: 'call-1.webp', ask: 'You hold eight, so you are allowed to call Show. Three rivals are still in, and you can see only two of their cards. The lowest hand wins.',
        from: 16.6, to: 24.6, at: 20.3, choices: { 'Call Show': 'Tassel had six. A wrong Show costs 50, and the run ends at 100.', 'Wait a turn': 'Tassel had six, so calling Show here would have cost you 50.' }, next: 'Next table' },
      { pic: 'call-2.webp', ask: 'Eight again. One rival now, and he shows you nothing. You carry a Chalk Eye: it reveals a rival\u2019s total, once.',
        from: 34.9, to: 47.2, at: 36.5, choices: { 'Call Show blind': 'He had eleven, so it works this time. You were still guessing, and the last guess was worth 50.', 'Spend the Chalk Eye': 'Eleven. The Show is safe, and the Chalk Eye is gone. The real choice was which table to spend it on.' }, next: 'Start again' }
    ];
    var button = function (name, go) { var b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', go); row.append(b); return b; };
    var ask = function (n, user) {
      var s = STEPS[n]; if (film) { film.pause(); film.remove(); film = null; } clearTimeout(late);
      img.src = img.src.replace(/call-\d\.webp/, s.pic); text.textContent = s.ask; row.textContent = '';
      Object.keys(s.choices).forEach(function (c) { button(c, function () { play(n, c); }); });
      if (user) row.firstChild.focus({ preventScroll: true });
    };
    var play = function (n, choice) {
      var s = STEPS[n], done = false;
      var tell = function () { if (done) return; done = true; text.textContent = s.choices[choice]; button(s.next, function () { ask((n + 1) % STEPS.length, true); }).focus({ preventScroll: true }); };
      row.textContent = ''; text.textContent = choice + '\u2026';
      late = setTimeout(tell, (s.at - s.from) * 1000 + 2500); // the answer still comes if the clip cannot play
      var v = film = document.createElement('video'); film.muted = true; film.playsInline = true; film.src = box.dataset.src; film.setAttribute('aria-hidden', 'true'); film.tabIndex = -1;
      film.addEventListener('loadedmetadata', function () { v.currentTime = s.from; });
      film.addEventListener('seeked', function () { v.classList.add('is-on'); v.play().catch(function () { if (v === film) tell(); }); }, { once: true });
      film.addEventListener('timeupdate', function () { if (v !== film) return; if (v.currentTime >= s.at) tell(); if (v.currentTime >= s.to) v.pause(); });
      film.addEventListener('error', function () { if (v === film) tell(); });
      img.after(film);
    };
    ask(0);
  });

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
