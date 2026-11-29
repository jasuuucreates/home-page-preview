(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (min-width: 1100px)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var header = document.querySelector('.site-head');

  var lenis = null;
  if (!calm && window.Lenis) {
    lenis = new Lenis({ autoRaf: true, duration: 1.2, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true, wheelMultiplier: 0.9 });
  }
  function headH() { return header ? header.getBoundingClientRect().height : 0; }
  document.querySelectorAll('a[href^="#"]:not([data-cinema])').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1), el = id ? document.getElementById(id) : null;
      if (!el) return;
      e.preventDefault();
      var land = function () { if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); };
      if (lenis) lenis.scrollTo(id === 'top' ? 0 : el, { duration: 1.4, onComplete: land });
      else { window.scrollTo({ top: id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - headH() - 16, behavior: calm ? 'auto' : 'smooth' }); land(); }
      history.replaceState(null, '', '#' + id);
    });
  });

  var reveal = document.querySelectorAll('[data-reveal], .rv-rows, #months, #lives, #gem');
  function show(el) { el.classList.add(el.id === 'months' ? 'run' : 'in'); }
  if (calm || !hasIO) reveal.forEach(show);
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    reveal.forEach(function (el) { io.observe(el); });
  }

  var depth = Array.prototype.slice.call(document.querySelectorAll('.depth'));
  if (!calm && depth.length) {
    var vis = new Set(), ticking = false;
    var dio = hasIO ? new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? vis.add(e.target) : vis.delete(e.target); }); }) : null;
    depth.forEach(function (d) { dio ? dio.observe(d) : vis.add(d); });
    var paint = function () {
      ticking = false; var vh = window.innerHeight;
      vis.forEach(function (d) { var r = d.getBoundingClientRect(); var p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh)); d.querySelector('img').style.setProperty('--py', (p * -3.2).toFixed(2) + '%'); });
    };
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
    paint();
  }

  function load(v, src) { if (src && v.getAttribute('src') !== src) { v.src = src; v.load(); } }
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  var card = document.querySelector('.film-card'), cardV = card && card.querySelector('video');
  if (cardV && !calm && hasIO) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { load(cardV, cardV.dataset.src); play(cardV); cardV.addEventListener('playing', function () { cardV.classList.add('on'); }, { once: true }); }
        else cardV.pause();
      });
    }, { threshold: 0.35 }).observe(card);
  }
  var pf = document.querySelector('.program-film'), pfV = pf && pf.querySelector('video');
  if (pfV && !calm && hasIO) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { load(pfV, pfV.dataset.src); play(pfV); pfV.addEventListener('playing', function () { pfV.classList.add('on'); }, { once: true }); }
        else pfV.pause();
      });
    }, { threshold: 0.3 }).observe(pf);
  }

  var monitor = document.querySelector('.monitor');
  var rows = Array.prototype.slice.call(document.querySelectorAll('.row'));
  if (monitor && canHover) {
    var vA = monitor.querySelector('.sa'), vB = monitor.querySelector('.sb'), still = monitor.querySelector('.si');
    var mName = monitor.querySelector('.m-name'), mFig = monitor.querySelector('.m-fig'), mWhen = monitor.querySelector('.m-when'), mDur = monitor.querySelector('.m-dur');
    var front = vA, current = null;
    var setStill = function (row) {
      still.src = row.dataset.still; still.className = 'si'; still.style.setProperty('--pos', row.dataset.pos || '50% 50%');
      requestAnimationFrame(function () { still.classList.add('on'); });
    };
    var pick = function (row) {
      if (row === current) return; current = row;
      rows.forEach(function (r) { r.classList.toggle('is-on', r === row); });
      mName.textContent = row.querySelector('.who strong').textContent;
      mFig.textContent = row.querySelector('.fig').textContent;
      mWhen.textContent = row.querySelector('.when').textContent;
      mDur.textContent = ', ' + row.querySelector('.dur').textContent;
      [vA, vB].forEach(function (v) { v.classList.remove('on'); v.pause(); });
      still.classList.remove('on');
      if (row.dataset.loop && !calm) {
        var back = front === vA ? vB : vA; front = back;
        back.className = back === vA ? 'sa' : 'sb'; back.style.setProperty('--pos', row.dataset.pos || '50% 50%');
        back.poster = row.dataset.still; load(back, row.dataset.loop); back.currentTime = 0;
        var go = function () { if (current === row) { back.classList.add('on'); play(back); } };
        if (back.readyState >= 2) go(); else back.addEventListener('loadeddata', go, { once: true });
        setStill(row);
        back.addEventListener('playing', function () { if (current === row) still.classList.remove('on'); }, { once: true });
      } else setStill(row);
    };
    rows.forEach(function (r) { r.addEventListener('mouseenter', function () { pick(r); }); r.addEventListener('focus', function () { pick(r); }); });
    var prime = function () { if (current) return; rows[0].classList.add('is-on'); setStill(rows[0]); };
    if (hasIO) { var pio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { prime(); pio.disconnect(); } }, { rootMargin: '400px 0px' }); pio.observe(monitor); } else prime();
  }

  document.querySelectorAll('.ep').forEach(function (ep) {
    var v = ep.querySelector('video');
    var on = function () { if (calm) return; load(v, ep.dataset.loop); ep.classList.add('live'); play(v); };
    var off = function () { ep.classList.remove('live'); v.pause(); };
    ep.addEventListener('mouseenter', on); ep.addEventListener('mouseleave', off);
    ep.addEventListener('focus', on); ep.addEventListener('blur', off);
  });

  var cinema = document.getElementById('cinema'), frame = document.getElementById('cinema-frame');
  var title = document.getElementById('cinema-title'), out = document.getElementById('cinema-out');
  var opener = null, origin = null;
  function rectOf(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  function fly(from, to, done) {
    if (calm || !from) { frame.style.transform = ''; if (done) done(); return; }
    var sx = from.w / to.w, sy = from.h / to.h;
    frame.style.transition = 'none';
    frame.style.transform = 'translate(' + (from.x - to.x) + 'px,' + (from.y - to.y) + 'px) scale(' + sx + ',' + sy + ')';
    frame.getBoundingClientRect();
    frame.style.transition = 'transform 820ms cubic-bezier(0.16, 1, 0.3, 1)';
    frame.style.transform = '';
    if (done) setTimeout(done, 820);
  }
  function openFilm(kind, data, trigger, src) {
    opener = trigger; origin = src || trigger;
    frame.innerHTML = '';
    frame.className = 'cinema-frame' + (kind === 'story' ? ' v' : '');
    frame.style.setProperty('--r', kind === 'story' ? '576 / 1024' : (data.ratio ? data.ratio.replace('/', ' / ') : '16 / 9'));
    var media;
    if (kind === 'story') {
      media = document.createElement('video');
      media.src = 'media/story-full.mp4'; media.poster = 'img/story-poster.jpg';
      media.controls = true; media.playsInline = true; media.autoplay = true;
      media.setAttribute('aria-label', 'Jeanne Omlor: I thought my life was over at 54 years old');
      title.innerHTML = 'I thought my life was over at 54 years old<span>Jeanne Omlor, 2 minutes</span>';
      out.hidden = true;
    } else {
      media = document.createElement('iframe');
      media.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
      media.allowFullscreen = true;
      if (kind === 'vimeo') {
        media.src = 'https://player.vimeo.com/video/' + data.id + '?autoplay=1&dnt=1&title=0&byline=0&portrait=0';
        media.title = data.name + ', client interview';
        title.innerHTML = data.name + '<span>' + data.fig + ' ' + data.when + '</span>';
        out.href = 'https://vimeo.com/' + data.id; out.querySelector('span').textContent = 'Open on Vimeo';
      } else {
        media.src = 'https://www.youtube-nocookie.com/embed/' + data.id + '?autoplay=1&rel=0&playsinline=1';
        media.title = data.name;
        title.innerHTML = data.name + '<span>Business. Wealth. Impact.</span>';
        out.href = 'https://www.youtube.com/watch?v=' + data.id; out.querySelector('span').textContent = 'Open on YouTube';
      }
      out.hidden = false;
    }
    frame.appendChild(media);
    cinema.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    if (lenis) lenis.stop();
    requestAnimationFrame(function () {
      cinema.classList.add('open');
      fly(origin && origin.offsetParent ? rectOf(origin) : null, rectOf(frame));
      cinema.querySelector('.cinema-close').focus({ preventScroll: true });
    });
  }
  function closeFilm() {
    if (!cinema.classList.contains('open')) return;
    var m = frame.querySelector('video'); if (m) m.pause();
    cinema.classList.remove('open');
    var back = origin && origin.offsetParent ? rectOf(origin) : null, now = rectOf(frame);
    var finish = function () { frame.innerHTML = ''; frame.style.transition = ''; frame.style.transform = ''; cinema.hidden = true; document.documentElement.style.overflow = ''; if (lenis) lenis.start(); if (opener) opener.focus({ preventScroll: true }); };
    if (!calm && back) {
      frame.style.transition = 'transform 640ms cubic-bezier(0.65, 0, 0.35, 1)';
      frame.style.transform = 'translate(' + (back.x - now.x) + 'px,' + (back.y - now.y) + 'px) scale(' + (back.w / now.w) + ',' + (back.h / now.h) + ')';
      setTimeout(finish, 520);
    } else finish();
  }
  cinema.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeFilm(); });
  document.addEventListener('keydown', function (e) {
    if (cinema.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeFilm(); }
    if (e.key === 'Tab') {
      var f = Array.prototype.slice.call(cinema.querySelectorAll('button, a[href]:not([hidden]), iframe, video')).filter(function (x) { return !x.hidden; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  var plain = function (e) { return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1; };
  document.querySelectorAll('[data-cinema="story"]').forEach(function (t) {
    t.addEventListener('click', function (e) { e.preventDefault(); openFilm('story', {}, t, card || t); });
  });
  rows.forEach(function (r) {
    r.addEventListener('click', function (e) {
      if (plain(e)) return; e.preventDefault();
      openFilm('vimeo', { id: r.dataset.vimeo, ratio: r.dataset.ratio, name: r.querySelector('.who strong').textContent, fig: r.querySelector('.fig').textContent, when: r.querySelector('.when').textContent }, r, canHover && monitor ? monitor.querySelector('.screen') : r.querySelector('.face'));
    });
  });
  document.querySelectorAll('.ep').forEach(function (ep) {
    ep.addEventListener('click', function (e) { if (plain(e)) return; e.preventDefault(); openFilm('youtube', { id: ep.dataset.youtube, name: ep.querySelector('h3').textContent }, ep, ep.querySelector('.ep-thumb')); });
  });

  var more = document.getElementById('more');
  if (more && window.matchMedia('(min-width: 900px)').matches) { more.open = true; more.classList.add('auto'); }

  var sticky = document.getElementById('sticky'), heroBtn = document.getElementById('hero-book');
  if (sticky && hasIO) {
    var heroGone = false, asksOn = new Set();
    var upd = function () { var on = heroGone && asksOn.size === 0; sticky.classList.toggle('show', on); sticky.setAttribute('aria-hidden', on ? 'false' : 'true'); sticky.querySelector('a').tabIndex = on ? 0 : -1; };
    new IntersectionObserver(function (e) { heroGone = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; upd(); }).observe(heroBtn);
    var askIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) asksOn.add(e.target); else asksOn.delete(e.target); }); upd(); });
    document.querySelectorAll('main a[href*="oncehub"]:not(#hero-book)').forEach(function (a) { askIO.observe(a); });
  }
})();
