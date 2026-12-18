/* ===================================================================
   TJ STUDIO — Front-end interactions (v3, mobile-safe)
   =================================================================== */
(function () {
  'use strict';

  /* ---------- CONFIG (edit here) ---------- */
  var WA_NUMBER = '919371527539'; // country code + number, no "+" or spaces
  // Paste your Google review link (Business Profile > "Ask for reviews" > copy link). Empty = button hidden.
  var GOOGLE_REVIEW_URL = '';

  function waTemplate(topic) {
    if (!topic || topic === 'general') {
      return 'Hello TJ Studio 👋\n\nI found you on your website and I\'m interested in your services.\n\n' +
             '• Name: \n• Business / Company: \n• City: \n• Requirement: \n• Budget (approx): \n• Timeline: \n\nPlease share the details and a quote. Thank you!';
    }
    return 'Hello TJ Studio 👋\n\nI\'m interested in *' + topic + '*.\n\n' +
           '• Name: \n• Business / Company: \n• City: \n• Requirement details: \n• Budget (approx): \n• Timeline: \n\nPlease share the details and a quote. Thank you!';
  }
  function waLink(text) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text); }

  function init() {
    var isSmall = window.matchMedia('(max-width: 680px)').matches;

    /* ---------- WhatsApp links ---------- */
    document.querySelectorAll('.js-wa').forEach(function (el) {
      el.setAttribute('href', waLink(waTemplate(el.getAttribute('data-msg'))));
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    });

    var waFloat = document.querySelector('.wa-float');
    if (waFloat && !isSmall) {
      setTimeout(function () { waFloat.classList.add('tip-on'); }, 2500);
      setTimeout(function () { waFloat.classList.remove('tip-on'); }, 9000);
    }

    /* ---------- Google review button ---------- */
    var reviewBtn = document.getElementById('reviewBtn');
    if (reviewBtn && GOOGLE_REVIEW_URL) { reviewBtn.setAttribute('href', GOOGLE_REVIEW_URL); reviewBtn.hidden = false; }

    var yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* ---------- Navbar shadow + back to top ---------- */
    var navbar = document.getElementById('navbar');
    var backToTop = document.getElementById('backToTop');
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.pageYOffset || document.documentElement.scrollTop;
        if (navbar) navbar.classList.toggle('scrolled', y > 20);
        if (backToTop) backToTop.classList.toggle('show', y > 600);
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (backToTop) backToTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

    /* ---------- Mobile menu ---------- */
    var navToggle = document.getElementById('navToggle');
    var navLinks = document.getElementById('navLinks');
    var navOverlay = document.getElementById('navOverlay');
    function setMenu(open) {
      if (!navLinks) return;
      navLinks.classList.toggle('open', open);
      if (navOverlay) navOverlay.classList.toggle('show', open);
      document.body.classList.toggle('menu-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (navToggle && navLinks) {
      navToggle.addEventListener('click', function () { setMenu(!navLinks.classList.contains('open')); });
      if (navOverlay) navOverlay.addEventListener('click', function () { setMenu(false); });
      navLinks.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
      window.addEventListener('resize', function () { if (window.innerWidth > 860) setMenu(false); });
    }

    /* ---------- Smooth anchor scroll with sticky-header offset ---------- */
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (!id || id.length < 2) return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        var offset = (navbar ? navbar.offsetHeight : 70) + 6;
        // wait a frame so the menu can close and body scrolling is restored first
        requestAnimationFrame(function () {
          var top = target.getBoundingClientRect().top + window.pageYOffset - offset;
          window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
        });
        if (history.replaceState) history.replaceState(null, '', id);
      });
    });

    /* ---------- Active nav link on scroll ---------- */
    var linkMap = {};
    document.querySelectorAll('.nav-link').forEach(function (l) { linkMap[l.getAttribute('href').slice(1)] = l; });
    var hasIO = 'IntersectionObserver' in window;
    if (hasIO) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && linkMap[en.target.id]) {
            Object.keys(linkMap).forEach(function (k) { linkMap[k].classList.remove('active'); });
            linkMap[en.target.id].classList.add('active');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });
    }

    /* ---------- Reveal on scroll (mobile-safe) ---------- */
    var revealEls = document.querySelectorAll('.reveal');
    function showAll() { revealEls.forEach(function (el) { el.classList.add('in'); }); }
    if (hasIO) {
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); ro.unobserve(en.target); }
        });
      }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach(function (el) { ro.observe(el); });
      // Anything already on screen or above (e.g. page opened via #contact link) shows immediately
      revealEls.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); });
    } else {
      showAll();
    }

    /* ---------- Animated counters ---------- */
    function runCounter(el) {
      var end = parseInt(el.getAttribute('data-count'), 10) || 0;
      var pre = el.getAttribute('data-prefix') || '';
      var suf = el.getAttribute('data-suffix') || '';
      var start = null, dur = 1200;
      function tick(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        el.textContent = pre + Math.round(end * (1 - Math.pow(1 - p, 3))) + suf;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    var counters = document.querySelectorAll('[data-count]');
    if (hasIO) {
      var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { runCounter(en.target); co.unobserve(en.target); } });
      }, { threshold: 0.4 });
      counters.forEach(function (c) { co.observe(c); });
    }

    /* ---------- Image fallback ---------- */
    document.querySelectorAll('img').forEach(function (img) {
      img.addEventListener('error', function () { img.style.visibility = 'hidden'; }, { once: true });
    });

    /* ================= CONTACT FORM ================= */
    var form = document.getElementById('contactForm');
    if (!form) return;
    var submitBtn = document.getElementById('submitBtn');
    var submitBtnText = document.getElementById('submitBtnText');
    var formStatus = document.getElementById('formStatus');
    var formWaBtn = document.getElementById('formWaBtn');

    function val(id) { return (document.getElementById(id).value || '').trim(); }
    function setErr(id, on) { var g = document.getElementById(id); if (g) g.classList.toggle('error', on); }
    function isEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
    function status(type, msg) {
      formStatus.className = 'form-status show ' + type;
      formStatus.innerHTML = '<i class="fa-solid ' + (type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation') + '"></i> ' + msg;
      if (isSmall) formStatus.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    function encode(data) {
      return Object.keys(data).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(data[k]); }).join('&');
    }
    function validate(requireEmail) {
      var ok = true;
      ['group-name', 'group-email', 'group-phone', 'group-message'].forEach(function (g) { setErr(g, false); });
      if (val('name').length < 2) { setErr('group-name', true); ok = false; }
      if (requireEmail && !isEmail(val('email'))) { setErr('group-email', true); ok = false; }
      if (!requireEmail && val('email') && !isEmail(val('email'))) { setErr('group-email', true); ok = false; }
      if (val('phone') && !/^[0-9+\-\s()]{7,20}$/.test(val('phone'))) { setErr('group-phone', true); ok = false; }
      if (val('message').length < 10) { setErr('group-message', true); ok = false; }
      return ok;
    }

    formWaBtn.addEventListener('click', function () {
      if (!validate(false)) { status('error', 'Please fill your name and project details to continue on WhatsApp.'); return; }
      var text = 'Hello TJ Studio 👋\n\n' +
        '• Name: ' + val('name') + '\n' +
        (val('email') ? '• Email: ' + val('email') + '\n' : '') +
        (val('phone') ? '• Phone: ' + val('phone') + '\n' : '') +
        '• Service: ' + document.getElementById('service').value + '\n' +
        '• Project details: ' + val('message') + '\n\nPlease share a quote. Thank you!';
      // location.href is more reliable than window.open on mobile (no popup blocker)
      if (isSmall) { window.location.href = waLink(text); } else { window.open(waLink(text), '_blank', 'noopener'); }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (document.getElementById('bot-field').value) return;
      if (!validate(true)) { status('error', 'Please fix the highlighted fields and try again.'); return; }

      var payload = {
        name: val('name'), email: val('email'), phone: val('phone'),
        service: document.getElementById('service').value, message: val('message')
      };
      submitBtn.setAttribute('disabled', 'true');
      submitBtnText.textContent = 'Sending...';
      formStatus.className = 'form-status';

      function netlifyForms() {
        return fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: encode(Object.assign({ 'form-name': 'contact-notify' }, payload))
        }).then(function (r) { if (!r.ok) throw new Error('Form service unavailable'); });
      }

      fetch('/.netlify/functions/send-email', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      })
        .then(function (res) {
          netlifyForms().catch(function () {});
          if (!res.ok) throw new Error('fn');
          status('success', 'Thank you! Your message has been sent. We\'ve also emailed you a confirmation.');
        })
        .catch(function () {
          return netlifyForms().then(function () {
            status('success', 'Thank you! Your enquiry has been received. We\'ll get back to you within 24 hours.');
          });
        })
        .then(function () { form.reset(); })
        .catch(function () {
          status('error', 'We could not send your message right now. Please use the WhatsApp button or email connect@tjstudio.in.');
        })
        .finally(function () {
          submitBtn.removeAttribute('disabled');
          submitBtnText.textContent = 'Send Message';
        });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
