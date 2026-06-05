/* ===== KIS Public Enhancements v2
 * Fix: certificate lightbox now uses event delegation so it works
 * with Swiper loop clones AND admin-injected slides.
 * ===========================================================*/
(function () {
  'use strict';

  var PHONE_RAW = '+998992823700';
  var PHONE_PRETTY = '+998 99 282 37 00';

  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'style') e.style.cssText = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (html != null) e.innerHTML = html;
    return e;
  }
  function detectLang() {
    var p = location.pathname;
    if (/ru\.html?$/i.test(p)) return 'ru';
    if (/en\.html?$/i.test(p)) return 'en';
    return 'uz';
  }
  var L = detectLang();
  var T = {
    uz: { call: "Qo'ng'iroq qilish", callShort: "Qo'ng'iroq", close: 'Yopish', prev: 'Oldingi', next: 'Keyingi' },
    ru: { call: 'Позвонить', callShort: 'Звонок', close: 'Закрыть', prev: 'Назад', next: 'Вперёд' },
    en: { call: 'Call us', callShort: 'Call', close: 'Close', prev: 'Previous', next: 'Next' }
  }[L];

  /* phone link highlight */
  function highlightPhones() {
    $all('a[href]').forEach(function (a) {
      var h = (a.getAttribute('href') || '').replace(/\s+/g, '');
      if (h === 'tel:' + PHONE_RAW || h === PHONE_RAW) {
        a.setAttribute('href', 'tel:' + PHONE_RAW);
        a.classList.add('kis-phone-link');
      } else if (/^tel:\+?\d/.test(h)) {
        a.classList.add('kis-phone-link');
      }
    });
  }

  /* ===== Certificate fullscreen lightbox ===== */
  var _lb = null, _lbImgs = [], _lbIdx = 0;

  function buildLightbox() {
    if (_lb) return _lb;
    _lb = el('div', { class: 'kis-lb', 'aria-hidden': 'true' },
      '<button class="kis-lb-x" type="button" aria-label="' + T.close + '">&times;</button>' +
      '<button class="kis-lb-arrow kis-lb-prev" type="button" aria-label="' + T.prev + '">&#10094;</button>' +
      '<button class="kis-lb-arrow kis-lb-next" type="button" aria-label="' + T.next + '">&#10095;</button>' +
      '<div class="kis-lb-stage"><img alt=""><div class="kis-lb-cap"></div></div>' +
      '<div class="kis-lb-count"></div>');
    document.body.appendChild(_lb);
    _lb.addEventListener('click', function (ev) {
      if (ev.target === _lb || ev.target.classList.contains('kis-lb-stage')) closeLb();
    });
    _lb.querySelector('.kis-lb-x').onclick = closeLb;
    _lb.querySelector('.kis-lb-prev').onclick = function (e) { e.stopPropagation(); navLb(-1); };
    _lb.querySelector('.kis-lb-next').onclick = function (e) { e.stopPropagation(); navLb(1); };
    document.addEventListener('keydown', function (e) {
      if (!_lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') navLb(-1);
      else if (e.key === 'ArrowRight') navLb(1);
    });
    var sx = 0, sy = 0;
    _lb.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    _lb.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0]; var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) navLb(dx < 0 ? 1 : -1);
    });
    return _lb;
  }
  function openLb(idx) {
    buildLightbox();
    _lbIdx = idx;
    paintLb();
    _lb.classList.add('open');
    _lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function navLb(d) {
    if (!_lbImgs.length) return;
    _lbIdx = (_lbIdx + d + _lbImgs.length) % _lbImgs.length;
    paintLb();
  }
  function paintLb() {
    var img = _lb.querySelector('img'); var cap = _lb.querySelector('.kis-lb-cap');
    var cur = _lbImgs[_lbIdx];
    img.style.opacity = 0;
    img.onload = function () { img.style.opacity = 1; };
    img.src = cur.src;
    img.alt = cur.alt || '';
    cap.textContent = cur.cap || '';
    cap.style.display = cur.cap ? '' : 'none';
    _lb.querySelector('.kis-lb-count').textContent = (_lbIdx + 1) + ' / ' + _lbImgs.length;
    var multi = _lbImgs.length > 1;
    $all('.kis-lb-arrow', _lb).forEach(function (a) { a.style.display = multi ? '' : 'none'; });
  }
  function closeLb() {
    if (!_lb) return;
    _lb.classList.remove('open');
    _lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* Collect UNIQUE certificate images (skip Swiper clones by src dedupe). */
  function collectCertImages() {
    var imgs = $all('.achievements-section .swiper-slide:not(.swiper-slide-duplicate) .cert-slide img, .achievements-section .swiper-slide:not(.swiper-slide-duplicate) .slide-img-box img');
    if (!imgs.length) {
      imgs = $all('.achievements-section .cert-slide img, .achievements-section .slide-img-box img');
    }
    var seen = {};
    _lbImgs = [];
    imgs.forEach(function (im) {
      var src = im.currentSrc || im.src;
      if (!src || seen[src]) return;
      seen[src] = true;
      var slide = im.closest('.cert-slide');
      var title = '';
      if (slide) {
        var h = slide.querySelector('.slide-info h4');
        title = h ? h.textContent : '';
      }
      _lbImgs.push({ src: src, alt: im.alt || '', cap: (title || im.alt || '').trim() });
    });
    /* visual hint */
    $all('.achievements-section .slide-img-box img, .achievements-section .cert-slide img').forEach(function (im) {
      im.style.cursor = 'zoom-in';
    });
  }

  /* Collect news images (left small + right large) */
  function collectNewsImages() {
    var imgs = $all('.news-section .small-img-box img, .news-section .large-img-box img');
    var seen = {};
    var list = [];
    imgs.forEach(function (im) {
      var src = im.currentSrc || im.src;
      if (!src || seen[src]) return;
      seen[src] = true;
      var item = im.closest('.news-item-small, .news-right-column');
      var title = '';
      if (item) {
        var h = item.querySelector('.news-title');
        title = h ? h.textContent.trim() : '';
      }
      list.push({ src: src, alt: im.alt || '', cap: (title || im.alt || '').trim() });
    });
    imgs.forEach(function (im) { im.style.cursor = 'zoom-in'; });
    return list;
  }

  /* Event delegation — handles dynamic content, Swiper loop clones, admin rebuilds */
  function bindCertDelegation() {
    if (document.__kisCertDelegated) return;
    document.__kisCertDelegated = true;
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest) return;
      var certImg = ev.target.closest('.achievements-section .slide-img-box img, .achievements-section .cert-slide img');
      if (certImg) {
        ev.preventDefault();
        ev.stopPropagation();
        collectCertImages();
        var src = certImg.currentSrc || certImg.src;
        var idx = _lbImgs.findIndex(function (x) { return x.src === src; });
        openLb(idx >= 0 ? idx : 0);
        return;
      }
      var newsImg = ev.target.closest('.news-section .small-img-box img, .news-section .large-img-box img');
      if (newsImg) {
        ev.preventDefault();
        ev.stopPropagation();
        _lbImgs = collectNewsImages();
        var nsrc = newsImg.currentSrc || newsImg.src;
        var nidx = _lbImgs.findIndex(function (x) { return x.src === nsrc; });
        openLb(nidx >= 0 ? nidx : 0);
        return;
      }
    }, true); /* capture so VanillaTilt/Swiper drag don't swallow it */
  }

  /* ===== Smooth slider nav re-bind (defensive) ===== */
  function polishSliderNav() {
    var prev = $('.achievements-section .swiper-nav .prev, .achievements-section .nav-btn.prev');
    var next = $('.achievements-section .swiper-nav .next, .achievements-section .nav-btn.next');
    var swiperEl = $('.achievements-section .mySwiper, .achievements-section .swiper');
    if (!prev || !next || !swiperEl) return;
    function trigger(dir) {
      try {
        var sw = swiperEl.swiper || window.__kisCertSwiper;
        if (sw) { dir < 0 ? sw.slidePrev() : sw.slideNext(); }
      } catch (e) {}
    }
    if (!prev.__kisBound) { prev.__kisBound = true; prev.addEventListener('click', function (e) { e.preventDefault(); trigger(-1); }); }
    if (!next.__kisBound) { next.__kisBound = true; next.addEventListener('click', function (e) { e.preventDefault(); trigger(1); }); }
  }

  /* ===== Reorder teachers section higher ===== */
  function reorderTeachers() {
    var teachers = $('.teachers-section');
    if (!teachers) return;
    var about = $('.about-section') || $('.hero-section') || $('.school-section');
    if (!about || !about.parentNode) return;
    if (about.nextElementSibling === teachers) return;
    about.parentNode.insertBefore(teachers, about.nextElementSibling);
  }

  function hardenConsole() {
    try {
      if (location.protocol === 'file:' || /localhost|127\.0\.0\.1/.test(location.hostname)) return;
      var noop = function () {};
      ['log', 'debug', 'info', 'warn'].forEach(function (k) { console[k] = noop; });
    } catch (e) {}
  }

  function removeBottomFab() {
    $all('.kis-call-fab').forEach(function (n) { n.remove(); });
    $all('.kis-nav-call').forEach(function (n) { n.remove(); });
  }

  /* ===== boot ===== */
  function boot() {
    try {
      removeBottomFab();
      highlightPhones();
      bindCertDelegation();
      collectCertImages();
      collectNewsImages();
      polishSliderNav();
      reorderTeachers();
      /* Watch achievements section for admin/Swiper DOM changes */
      var section = $('.achievements-section');
      if (section && window.MutationObserver) {
        var mo = new MutationObserver(function () {
          collectCertImages();
          polishSliderNav();
        });
        mo.observe(section, { childList: true, subtree: true });
      }
      setTimeout(collectCertImages, 800);
      setTimeout(collectCertImages, 2200);
      hardenConsole();
    } catch (e) { /* never break the page */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
