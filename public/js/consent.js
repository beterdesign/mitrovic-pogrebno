/* Cookie and analytics choice (the [data-consent] panel). Nothing optional loads before a yes: the Cloudflare Web
   Analytics beacon (token in data-token) and any [data-consent-embed="<item>"] placeholder, such as a Google map.
   The choice is kept in this browser for a year, then we ask again; any [data-consent-open] link opens the panel. */
(function () {
  var box = document.querySelector('[data-consent]');
  if (!box) return;
  var KEY = 'consent-v1';
  var YEAR = 365 * 864e5;
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  var ask = box.querySelector('[data-consent-ask]');
  var pick = box.querySelector('[data-consent-pick]');
  var items = $$('[data-consent-item]', box);

  var saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {}
  if (!saved || typeof saved.at !== 'number' || Date.now() - saved.at > YEAR) saved = null;

  // what is already running on this page; a script can't be taken back, so a later no reloads the page without it
  var loaded = {};

  function loadEmbed(el) {
    loaded[el.getAttribute('data-consent-embed')] = true;
    if (el.hasAttribute('data-loaded')) return;
    el.setAttribute('data-loaded', '');
    var f = document.createElement('iframe');
    f.src = el.getAttribute('data-src');
    f.title = el.getAttribute('data-title') || '';
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    f.allowFullscreen = true;
    el.appendChild(f);
  }

  function apply(c) {
    var token = box.getAttribute('data-token');
    if (c.analytics && !loaded.analytics && token) {
      loaded.analytics = true;
      var s = document.createElement('script');
      s.defer = true;
      s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      s.setAttribute('data-cf-beacon', JSON.stringify({ token: token }));
      document.head.appendChild(s);
    }
    $$('[data-consent-embed]').forEach(function (el) {
      if (c[el.getAttribute('data-consent-embed')]) loadEmbed(el);
    });
  }

  function view(choosing) {
    ask.hidden = choosing;
    pick.hidden = !choosing;
  }
  function open(choosing) {
    items.forEach(function (i) {
      i.checked = !!(saved && saved[i.getAttribute('data-consent-item')]);
    });
    view(choosing);
    box.hidden = false;
    void box.offsetWidth;
    box.classList.add('is-in');
  }
  function close() {
    box.classList.remove('is-in');
    setTimeout(function () {
      if (!box.classList.contains('is-in')) box.hidden = true;
    }, 400);
  }
  // all: true (accept), false (decline) or undefined (the switches as set)
  function decide(all) {
    var c = { at: Date.now() };
    items.forEach(function (i) {
      c[i.getAttribute('data-consent-item')] = all === undefined ? i.checked : all;
    });
    try {
      localStorage.setItem(KEY, JSON.stringify(c));
    } catch (e) {}
    saved = c;
    for (var k in loaded) if (loaded[k] && !c[k]) return location.reload();
    apply(c);
    close();
  }

  box.querySelector('[data-consent-accept]').addEventListener('click', function () {
    decide(true);
  });
  box.querySelector('[data-consent-decline]').addEventListener('click', function () {
    decide(false);
  });
  box.querySelector('[data-consent-save]').addEventListener('click', function () {
    decide();
  });
  box.querySelector('[data-consent-choose]').addEventListener('click', function () {
    view(true);
    if (items[0]) items[0].focus({ preventScroll: true });
  });
  $$('[data-consent-open]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      open(true);
      if (items[0]) items[0].focus({ preventScroll: true });
    });
  });
  // "show the map" on a placeholder loads that one embed for this visit only, without saving a choice
  $$('[data-consent-embed] [data-embed-load]').forEach(function (b) {
    b.addEventListener('click', function () {
      loadEmbed(b.closest('[data-consent-embed]'));
    });
  });

  if (saved) apply(saved);
  else open(false);
})();
