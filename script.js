/* PocketGuard download page. Everything here is an extra: without it the page still shows
   everything and every Download link goes to the latest release on GitHub. */
(function () {
  'use strict';

  var API = 'https://api.github.com/repos/dev-andiverse/pocketguard-releases/releases/latest';
  var INSTALLER = /^PocketGuard-.*\.exe$/i;

  function isWindows(userAgent, platform) {
    var ua = String(userAgent || '');
    if (/Windows Phone/i.test(ua)) return false;
    if (/Windows NT/i.test(ua)) return true;
    return /^Win/i.test(String(platform || '')) && !/Android|iPhone|iPad|Mac/i.test(ua);
  }

  function detectBrowser(userAgent) {
    var ua = String(userAgent || '');
    if (/Edg\//.test(ua)) return 'edge';
    if (/OPR\/|Opera|Vivaldi|YaBrowser|SamsungBrowser/.test(ua)) return 'other';
    if (/Chrome\//.test(ua)) return 'chrome';
    return 'other';
  }

  function markBrowser(doc, win) {
    var card = doc.querySelector('[data-browser="' + detectBrowser(win.navigator.userAgent) + '"]');
    if (!card) return;
    card.classList.add('is-yours');
    var h = card.querySelector('h4');
    if (h) h.insertAdjacentHTML('beforeend', ' <span class="yours">Your browser</span>');
  }

  function formatSize(bytes) {
    return Math.round((Number(bytes) || 0) / 1048576) + ' MB';
  }

  function pickInstaller(release) {
    if (!release || !release.tag_name || !Array.isArray(release.assets)) return null;
    var asset = null;
    for (var i = 0; i < release.assets.length; i++) {
      var a = release.assets[i];
      if (a && INSTALLER.test(a.name || '') && a.browser_download_url) { asset = a; break; }
    }
    if (!asset) return null;
    var tag = String(release.tag_name);
    return {
      version: /^v/i.test(tag) ? tag : 'v' + tag,
      url: asset.browser_download_url,
      size: formatSize(asset.size),
      filename: asset.name
    };
  }

  function fetchLatest(fetchFn, timeoutMs) {
    var f = fetchFn || (typeof fetch === 'function' ? fetch : null);
    var limit = timeoutMs == null ? 4000 : timeoutMs;
    if (!f) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var timer = setTimeout(function () { resolve(null); }, limit);
      Promise.resolve()
        .then(function () { return f(API, { headers: { Accept: 'application/vnd.github+json' } }); })
        .then(function (res) { return res && res.ok ? res.json() : null; })
        .then(function (data) { clearTimeout(timer); resolve(data || null); },
              function () { clearTimeout(timer); resolve(null); });
    });
  }

  function tabKeyTarget(current, key, count) {
    if (key === "ArrowRight" || key === "ArrowDown") return (current + 1) % count;
    if (key === "ArrowLeft" || key === "ArrowUp") return (current - 1 + count) % count;
    if (key === "Home") return 0;
    if (key === "End") return count - 1;
    return null;
  }

  function setUpTabs(doc) {
    var list = doc.querySelector("[role=tablist]");
    if (!list) return;
    var tabs = list.querySelectorAll("[role=tab]");
    var select = function (index, focus) {
      for (var i = 0; i < tabs.length; i++) {
        var on = i === index;
        var panel = doc.getElementById(tabs[i].getAttribute("aria-controls"));
        tabs[i].setAttribute("aria-selected", on ? "true" : "false");
        tabs[i].tabIndex = on ? 0 : -1;
        if (panel) {
          if (on && panel.hidden) {
            panel.hidden = false;
            panel.classList.remove("is-entering");
            void panel.offsetWidth; // restart the crossfade if tabs are switched quickly
            panel.classList.add("is-entering");
          } else if (!on) {
            panel.hidden = true;
          }
        }
      }
      if (focus) tabs[index].focus();
    };
    for (var i = 0; i < tabs.length; i++) {
      (function (index) {
        tabs[index].addEventListener("click", function () { select(index, false); });
        tabs[index].addEventListener("keydown", function (e) {
          var next = tabKeyTarget(index, e.key, tabs.length);
          if (next === null) return;
          e.preventDefault();
          select(next, true);
        });
      })(i);
    }
  }

  function setText(doc, selector, value) {
    var els = doc.querySelectorAll(selector);
    for (var i = 0; i < els.length; i++) els[i].textContent = value;
  }

  function showOsNote(doc, win) {
    var note = doc.getElementById('os-note');
    var button = doc.getElementById('copy-link');
    if (!note) return;
    note.hidden = false;
    if (!button) return;
    button.addEventListener('click', function () {
      var url = win.location.href.split('#')[0];
      var done = function () {
        button.textContent = 'Link copied';
        setTimeout(function () { button.textContent = 'Copy link'; }, 2000);
      };
      var fallback = function () {
        var input = doc.getElementById('copy-link-field');
        if (!input) {
          input = doc.createElement('input');
          input.id = 'copy-link-field';
          input.readOnly = true;
          input.setAttribute('aria-label', 'Page link');
          note.appendChild(input);
        }
        input.value = url;
        input.focus();
        input.select();
      };
      if (win.navigator.clipboard && win.navigator.clipboard.writeText) {
        win.navigator.clipboard.writeText(url).then(done, fallback);
      } else {
        fallback();
      }
    });
  }

  function setUpReveal(doc, win) {
    var els = doc.querySelectorAll('[data-reveal]');
    var reduce = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !els.length) return;
    if (!('IntersectionObserver' in win)) return; // without the class, everything stays visible
    doc.documentElement.classList.add('reveal-on');
    var observer = new win.IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        var el = e.target;
        if (e.isIntersecting) {
          el.classList.add('is-visible');
          el.classList.remove('is-above');
        } else if (e.boundingClientRect.top < 0) {
          // Scrolled past the top: fade out upwards, fade back in when it returns
          el.classList.remove('is-visible');
          el.classList.add('is-above');
        } else {
          // Below the screen again (scrolling back up): reset so it rises in next time
          el.classList.remove('is-visible', 'is-above');
        }
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    for (var i = 0; i < els.length; i++) observer.observe(els[i]);
  }

  function setUpHeader(doc, win) {
    var header = doc.querySelector('header.top');
    if (!header) return;
    var update = function () { header.classList.toggle('scrolled', win.scrollY > 8); };
    win.addEventListener('scroll', update, { passive: true });
    update();
  }

  /** Manual page: marks the contents link for the section being read. */
  function setUpToc(doc, win) {
    var links = doc.querySelectorAll('.toc a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in win)) return;
    var byId = {};
    for (var i = 0; i < links.length; i++) byId[links[i].getAttribute('href').slice(1)] = links[i];
    var io = new win.IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        for (var k in byId) byId[k].classList.toggle('is-current', k === e.target.id);
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    for (var id in byId) { var sec = doc.getElementById(id); if (sec) io.observe(sec); }
  }

  function init(doc, win) {
    doc = doc || document;
    win = win || window;
    doc.documentElement.classList.remove('no-js');
    doc.documentElement.classList.add('js');
    setUpReveal(doc, win);
    setUpHeader(doc, win);
    setUpTabs(doc);
    markBrowser(doc, win);
    setUpToc(doc, win);
    if (!isWindows(win.navigator.userAgent, win.navigator.platform)) showOsNote(doc, win);
    fetchLatest(win.fetch && win.fetch.bind(win)).then(function (release) {
      var info = pickInstaller(release);
      if (!info) return;
      setText(doc, '[data-version]', info.version);
      setText(doc, '[data-size]', info.size);
      setText(doc, '[data-filename]', info.filename);
      var links = doc.querySelectorAll('[data-download]');
      for (var i = 0; i < links.length; i++) links[i].href = info.url;
    });
  }

  var api = { isWindows: isWindows, detectBrowser: detectBrowser, formatSize: formatSize, pickInstaller: pickInstaller, fetchLatest: fetchLatest, tabKeyTarget: tabKeyTarget, init: init };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') {
    window.PocketGuardSite = api;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
    else init();
  }
})();
