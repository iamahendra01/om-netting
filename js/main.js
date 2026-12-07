/* =====================================================
   main.js  -  OM Netting Solutions (plain JavaScript, no libraries)
   Change the phone number below if it ever changes.
   ===================================================== */
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '917055602328';
  var ROOT = document.body.getAttribute('data-root') || '';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function on(list, evt, fn) { list.forEach(function (el) { el.addEventListener(evt, fn); }); }
  function lockScroll(lock) { document.documentElement.style.overflow = lock ? 'hidden' : ''; }

  /* ---------- 1. Reveal on scroll ---------- */
  var revealEls = $$('.reveal, .zimg');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 2. Header style + scroll progress bar ---------- */
  var header = $('.site-header');
  var bar = $('#scroll-progress');
  function onScroll() {
    var y = window.pageYOffset || 0;
    if (header) header.classList.toggle('at-top', y < 24);
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 3. Mobile menu ---------- */
  var menu = $('#mobile-menu');
  var menuBtn = $('[data-menu]');
  var ICON_MENU = menuBtn ? menuBtn.innerHTML : '';
  var ICON_X = '<svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>';
  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
    menu.style.clipPath = open ? 'circle(150% at calc(100% - 40px) 40px)' : 'circle(0% at calc(100% - 40px) 40px)';
    $$('nav a', menu).forEach(function (a, i) {
      a.style.transform = open ? 'none' : 'translateX(60px)';
      a.style.opacity = open ? '1' : '0';
      a.style.transitionDelay = open ? (200 + i * 60) + 'ms' : '0ms';
      a.tabIndex = open ? 0 : -1;
    });
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuBtn.innerHTML = open ? ICON_X : ICON_MENU;
    if (header) { header.style.zIndex = open ? '60' : ''; header.classList.toggle('menu-open', open); }  /* keep logo + X button above the menu */
    lockScroll(open);
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  if (menu) on($$('a', menu), 'click', function () { setMenu(false); });

  /* ---------- 4. Back to top ---------- */
  on($$('[data-top]'), 'click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- 5. Generic overlays (quote / search / lightbox) ---------- */
  var openOverlays = [];
  function openOverlay(el) {
    if (!el) return;
    el.hidden = false;
    el.setAttribute('aria-hidden', 'false');
    openOverlays.push(el);
    lockScroll(true);
  }
  function closeOverlay(el) {
    if (!el || el.hidden) return;
    el.hidden = true;
    el.setAttribute('aria-hidden', 'true');
    openOverlays = openOverlays.filter(function (o) { return o !== el; });
    if (!openOverlays.length) lockScroll(false);
    if (el.id === 'lightbox') stopVideo();
  }
  $$('.om-overlay').forEach(function (ov) {
    on($$('[data-close]', ov), 'click', function () { closeOverlay(ov); });
  });

  /* ---------- 6. Quote form  ->  opens WhatsApp with the details ---------- */
  var quoteModal = $('#quote-modal');
  on($$('[data-open-quote]'), 'click', function (e) {
    var btn = e.currentTarget;
    openOverlay(quoteModal);
    var select = $('select[name="service"]', quoteModal);
    if (select && btn.getAttribute('data-service')) select.value = btn.getAttribute('data-service');
    var first = $('input[name="name"]', quoteModal);
    if (first) setTimeout(function () { first.focus(); }, 60);
  });
  on($$('form[data-quote-form]'), 'submit', function (e) {
    e.preventDefault();
    var form = e.currentTarget;
    var msg = $('.om-msg', form);
    var f = function (n) { return (form.elements[n] && form.elements[n].value || '').trim(); };
    if (!f('name') || !f('phone')) { if (msg) msg.textContent = 'Please enter your name and phone number.'; return; }
    if (msg) msg.textContent = '';
    var lines = ['Hello OM Netting Solutions, I would like a free quote.', 'Name: ' + f('name'), 'Phone: ' + f('phone')];
    if (f('location')) lines.push('Location: ' + f('location'));
    if (f('service')) lines.push('Service: ' + f('service'));
    if (f('message')) lines.push('Details: ' + f('message'));
    window.open('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    form.reset();
    closeOverlay(quoteModal);
  });

  /* ---------- 7. Search ---------- */
  var searchBox = $('#search-modal');
  var searchInput = $('#search-input');
  var searchItems = $$('#search-list li');
  on($$('[data-open-search]'), 'click', function () {
    openOverlay(searchBox);
    if (searchInput) { searchInput.value = ''; filterSearch(); setTimeout(function () { searchInput.focus(); }, 60); }
  });
  function filterSearch() {
    var q = (searchInput.value || '').toLowerCase().trim();
    searchItems.forEach(function (li) { li.hidden = q && li.getAttribute('data-q').indexOf(q) === -1; });
  }
  if (searchInput) searchInput.addEventListener('input', filterSearch);

  /* ---------- 8. Enquiry list (saved services, kept in this browser) ---------- */
  var KEY = 'om-enquiry-list';
  var drawer = $('#enquiry-drawer');
  var enqBtn = $('[data-open-enquiry]');
  var enqUl = $('#enquiry-list');
  function loadList() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function saveList(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* storage blocked */ } }
  var saved = loadList();

  function renderEnquiry() {
    if (enqBtn) {
      var badge = $('.om-count', enqBtn);
      if (!badge) { badge = document.createElement('span'); badge.className = 'om-count'; enqBtn.appendChild(badge); }
      badge.textContent = saved.length; badge.hidden = !saved.length;
      enqBtn.setAttribute('aria-label', 'Enquiry list, ' + saved.length + ' saved');
    }
    if (enqUl) {
      enqUl.innerHTML = '';
      if (!saved.length) {
        var empty = document.createElement('li'); empty.className = 'text-muted-foreground'; empty.textContent = 'No services saved yet.'; enqUl.appendChild(empty);
      } else {
        saved.forEach(function (s) {
          var li = document.createElement('li'); li.className = 'om-enq-item';
          var a = document.createElement('a'); a.href = ROOT + 'pages/' + s.slug + '.html'; a.textContent = s.title;
          var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + s.title); x.innerHTML = '&times;';
          x.addEventListener('click', function () { toggleService(s.slug, s.title); });
          li.appendChild(a); li.appendChild(x); enqUl.appendChild(li);
        });
        var send = document.createElement('li');
        send.innerHTML = '<button type="button" class="btn-gold om-enq-send px-5 py-2.5 text-sm" data-send-enquiry>Send enquiry on WhatsApp</button>';
        enqUl.appendChild(send);
        $('[data-send-enquiry]', send).addEventListener('click', function () {
          var text = 'Hello OM Netting Solutions, I am interested in:\n' + saved.map(function (s) { return '- ' + s.title; }).join('\n');
          window.open('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
        });
      }
    }
    $$('[data-save-service]').forEach(function (b) {
      var isSaved = saved.some(function (s) { return s.slug === b.getAttribute('data-slug'); });
      b.textContent = isSaved ? 'Saved \u2713 (remove)' : 'Save to enquiry list';
      b.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
    });
  }
  function toggleService(slug, title) {
    var idx = -1;
    saved.forEach(function (s, i) { if (s.slug === slug) idx = i; });
    if (idx > -1) saved.splice(idx, 1); else saved.push({ slug: slug, title: title });
    saveList(saved); renderEnquiry();
  }
  on($$('[data-save-service]'), 'click', function (e) {
    var b = e.currentTarget; toggleService(b.getAttribute('data-slug'), b.getAttribute('data-title'));
  });

  function setDrawer(open) {
    if (!drawer) return;
    var back = drawer.children[0], panel = $('aside', drawer);
    drawer.classList.toggle('pointer-events-none', !open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) drawer.removeAttribute('inert'); else drawer.setAttribute('inert', '');
    back.classList.toggle('opacity-0', !open); back.classList.toggle('opacity-100', open);
    panel.classList.toggle('translate-x-full', !open); panel.classList.toggle('translate-x-0', open);
    lockScroll(open);
  }
  if (enqBtn) enqBtn.addEventListener('click', function () { setDrawer(true); });
  on($$('[data-close-enquiry]'), 'click', function () { setDrawer(false); });
  renderEnquiry();

  /* ---------- 9. Gallery: filter tabs + lightbox ---------- */
  var tiles = $$('[data-lightbox]');
  on($$('[data-filter]'), 'click', function (e) {
    var chosen = e.currentTarget.getAttribute('data-filter');
    $$('[data-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false'); });
    tiles.forEach(function (t) { t.hidden = !(chosen === 'all' || t.getAttribute('data-cat') === chosen); });
  });

  var lb = $('#lightbox');
  var lbImg = lb && $('img', lb), lbVid = lb && $('video', lb), lbCap = lb && $('figcaption', lb);
  var lbIndex = 0;
  function visibleTiles() { return tiles.filter(function (t) { return !t.hidden; }); }
  function stopVideo() { if (lbVid) { lbVid.pause(); lbVid.removeAttribute('src'); lbVid.load(); } }
  function showTile(i) {
    var list = visibleTiles(); if (!list.length) return;
    lbIndex = (i + list.length) % list.length;
    var t = list[lbIndex], img = $('img', t);
    lbCap.textContent = (t.getAttribute('aria-label') || '').replace(/^Play /, '');
    stopVideo();
    lbImg.src = img.getAttribute('src'); lbImg.alt = img.alt; lbImg.hidden = false; lbVid.hidden = true;
    var video = t.getAttribute('data-video');
    if (video) {                                  /* if the video file is missing we just keep showing the poster photo */
      lbVid.poster = img.getAttribute('src');
      lbVid.onloadeddata = function () { lbImg.hidden = true; lbVid.hidden = false; lbVid.play(); };
      lbVid.src = video;
    }
  }
  on(tiles, 'click', function (e) {
    openOverlay(lb); showTile(visibleTiles().indexOf(e.currentTarget));
  });
  if (lb) {
    $('[data-prev]', lb).addEventListener('click', function () { showTile(lbIndex - 1); });
    $('[data-next]', lb).addEventListener('click', function () { showTile(lbIndex + 1); });
  }

  /* ---------- 10. Keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (openOverlays.length) closeOverlay(openOverlays[openOverlays.length - 1]);
      else if (drawer && !drawer.classList.contains('pointer-events-none')) setDrawer(false);
      else if (menuBtn && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false);
    }
    if (lb && !lb.hidden) {
      if (e.key === 'ArrowLeft') showTile(lbIndex - 1);
      if (e.key === 'ArrowRight') showTile(lbIndex + 1);
    }
  });
})();

/* =====================================================
   PREMIUM ADD-ONS : Spaces tabs, cursor glow, tilt, magnetic buttons
   ===================================================== */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Spaces We Cover - tabs (click + arrow keys + auto-rotate until user interacts) */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.sp-tab'));
  var timer = null;
  function select(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j, panel = document.getElementById(t.getAttribute('aria-controls'));
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (panel) { panel.hidden = !on; panel.classList.toggle('is-active', on); }
    });
    if (focus) tabs[i].focus();
    tabs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { stop(); select(i); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { stop(); select((i + 1) % tabs.length, true); }
      if (e.key === 'ArrowLeft') { stop(); select((i - 1 + tabs.length) % tabs.length, true); }
    });
  });
  var sec = document.getElementById('spaces-we-cover');
  if (sec && tabs.length && !reduce && 'IntersectionObserver' in window) {
    var cur = 0;
    new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting && !timer && sec.dataset.touched !== '1') {
          timer = setInterval(function () { cur = (tabs.findIndex(function (t) { return t.classList.contains('is-active'); }) + 1) % tabs.length; select(cur); }, 6500);
        } else if (!e.isIntersecting) stop();
      });
    }, { threshold: .35 }).observe(sec);
    sec.addEventListener('pointerdown', function () { sec.dataset.touched = '1'; stop(); });
  }

  if (reduce || !window.matchMedia('(hover: hover)').matches) return;

  /* cursor glow */
  var glow = document.querySelector('.om-cursor-glow');
  if (glow) window.addEventListener('pointermove', function (e) {
    glow.style.setProperty('--mx', e.clientX + 'px'); glow.style.setProperty('--my', e.clientY + 'px');
  }, { passive: true });

  /* 3D tilt on cards */
  Array.prototype.slice.call(document.querySelectorAll('.service-card, .rounded-lg.border, .rounded-xl.border')).forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = 'perspective(900px) rotateX(' + (-y * 5) + 'deg) rotateY(' + (x * 6) + 'deg) translateY(-8px)';
    });
    c.addEventListener('pointerleave', function () { c.style.transform = ''; });
  });

  /* magnetic CTA buttons */
  Array.prototype.slice.call(document.querySelectorAll('.btn-gold')).forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .15) + 'px,' + ((e.clientY - r.top - r.height / 2) * .25 - 2) + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  /* gentle hero parallax */
  var heroImg = document.querySelector('.hero-image');
  if (heroImg) window.addEventListener('scroll', function () {
    var y = window.scrollY; if (y < 900) heroImg.style.translate = '0 ' + (y * .25) + 'px';
  }, { passive: true });
})();
