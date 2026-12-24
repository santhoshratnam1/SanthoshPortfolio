// The site's only script: menu, reel, hover clips, section links, picture viewer, contact form. No library; every link works without it.
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, calm = still || !!(navigator.connection && navigator.connection.saveData);
  var root = (document.currentScript.src || '').replace(/js\/refresh\.js.*$/, 'previews/');

  function clip(name) {
    var v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'none';
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    v.poster = root + name + '.webp'; v.src = root + name + '.mp4';
    return v;
  }
  // Lets go of a clip's decoder and buffer
  function drop(v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }

  // Home: one clip after another; hover or focus a project to jump to it
  var hero = document.querySelector('[data-reel]');
  if (hero) {
    var stage = hero.querySelector('.reel-stage'), items = [].slice.call(document.querySelectorAll('.reel-item'));
    var label = hero.querySelector('.reel-now span'), toggle = hero.querySelector('.reel-toggle');
    var page = document.querySelector('.home-page'), layers = [], on = -1, paused = calm, visible = true;
    var run = function () { var v = layers[on]; if (!v) return; if (paused || !visible) v.pause(); else v.play().catch(function () {}); };
    var show = function (i) {
      if (i === on) return;
      if (layers[on]) {
        var old = layers[on]; layers[on] = null;
        old.pause(); items[on].classList.remove('is-on');
        setTimeout(drop, 800, old); // the next clip fades in over it first
      }
      on = i;
      var v = layers[i] = clip(items[i].dataset.clip);
      v.addEventListener('ended', function () { if (on === i) show((i + 1) % items.length); });
      v.addEventListener('timeupdate', function () { items[i].style.setProperty('--p', v.currentTime / v.duration || 0); });
      stage.appendChild(v); v.offsetWidth; // paint once at opacity 0 so the fade runs
      v.classList.add('is-on'); items[i].classList.add('is-on');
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
    toggle.hidden = false; mark();
    // The page is painted first, then the film starts (also when the page waits unseen in the background)
    var film = function () { requestAnimationFrame(function () { setTimeout(function () { if (on < 0) show(0); }, 150); }); };
    if (document.readyState === 'complete') film(); else addEventListener('load', film);
  }

  // Cards with data-clip on the cover: play while hovered or focused
  if (!calm && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.has-clip[data-clip]').forEach(function (box) {
      var link = box.closest('a') || box, v;
      var go = function () { if (!v) { v = clip(box.dataset.clip); v.loop = true; box.appendChild(v); } var now = v; now.play().then(function () { if (now === v) box.classList.add('is-playing'); }, function () {}); };
      var stop = function () { if (v) { var old = v; v = null; old.pause(); box.classList.remove('is-playing'); setTimeout(drop, 400, old); } };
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
      a.href = img.dataset.full || img.currentSrc || img.src; img.before(a); a.append(img);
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

  // Phone menu: works by touch and keyboard, and says whether it is open
  var btn = document.querySelector('.mobile-menu-icon-wrapper');
  if (btn && menu) {
    btn.setAttribute('role', 'button'); btn.tabIndex = 0; btn.setAttribute('aria-label', 'Menu');
    btn.querySelectorAll('img').forEach(function (i) { i.alt = ''; });
    var isOpen = function () { return menu.classList.contains('menu-open'); };
    var setMenu = function (open) {
      menu.classList.toggle('menu-open', open); btn.parentNode.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open);
    };
    setMenu(false);
    btn.addEventListener('click', function () { setMenu(!isOpen()); });
    btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMenu(!isOpen()); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { setMenu(false); btn.focus(); } });
    document.addEventListener('click', function (e) { if (isOpen() && !menu.contains(e.target) && !btn.contains(e.target)) setMenu(false); });
    matchMedia('(min-width:768px)').addEventListener('change', function () { setMenu(false); });
    addEventListener('pagehide', function () { setMenu(false); }); // Back never returns to an open menu
  }

  // Links to a place on this page glide there and take the keyboard with them
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'), to = a && a.hash.length > 1 && document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!to || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    to.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    if (!to.matches('a,button,input,[tabindex]')) to.tabIndex = -1;
    to.focus({ preventScroll: true });
  });

  // A YouTube player weighs over a megabyte, so it loads when someone presses play. Without script the picture is a link.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-yt]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.yt + '?autoplay=1&rel=0'; f.title = a.dataset.title;
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    a.replaceWith(f); f.focus();
  });

  // Contact: copy the address
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    if (!navigator.clipboard) return;
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(b.dataset.copy).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 2000); });
    });
  });

  // Contact form: sends with EmailJS; if that fails, what they typed becomes a ready-made email
  var form = document.getElementById('email-form');
  if (form) {
    var send = document.getElementById('submit-btn'), sent = document.getElementById('success-message'), failed = document.getElementById('error-message'), sendText = send.value;
    var busy = function (on) { send.disabled = on; send.value = on ? 'Sending\u2026' : sendText; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name.value, email = form.elements.email.value, message = form.elements.message.value;
      busy(true); failed.style.display = 'none';
      var fail = function () {
        failed.querySelector('a').href = 'mailto:santhoshratnam1@gmail.com?subject=' + encodeURIComponent('Portfolio message from ' + name) + '&body=' + encodeURIComponent(message + '\n\n' + name + '\n' + email);
        failed.style.display = 'block'; busy(false);
      };
      if (!window.emailjs) return fail(); // blocked or offline
      emailjs.send('service_9ev801i', 'template_um013l4', { from_name: name, from_email: email, message: message, to_email: 'santhoshratnam1@gmail.com' }, '5VHngTIbvXsUizZvl').then(function () {
        form.reset(); busy(false); form.style.display = 'none';
        sent.style.display = 'block'; sent.tabIndex = -1; sent.focus();
      }, fail);
    });
  }

  // After the page is on screen: visitor counts, and the next page made ready while the pointer rests on its link
  var later = function () {
    if (window.dataLayer) { var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=G-22XWBXKG60'; document.head.append(g); }
    if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      var r = document.createElement('script'); r.type = 'speculationrules';
      r.textContent = JSON.stringify({ prerender: [{ where: { and: [{ href_matches: '/*.html*' }, { not: { selector_matches: '[target=_blank]' } }] }, eagerness: 'moderate' }] });
      document.head.append(r);
    }
    // Films near the screen look up their length; nothing else is fetched until play
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.preload = 'metadata'; near.unobserve(e.target); } }); });
    document.querySelectorAll('video[controls]').forEach(function (v) { near.observe(v); });
  };
  var idle = function () { (window.requestIdleCallback || setTimeout)(later, { timeout: 3000 }); };
  var loaded = function () { if (document.readyState === 'complete') idle(); else addEventListener('load', idle); };
  if (document.prerendering) document.addEventListener('prerenderingchange', loaded, { once: true }); else loaded();
})();
