/* Jacobrakai Music: player, discography cards, small motion touches.
   No dependencies. Track data is read from the cards in index.html. */
(function () {
  'use strict';

  var doc = document;
  var $ = function (id) { return doc.getElementById(id); };

  var EMBED = 'https://www.youtube-nocookie.com/embed/';
  var WATCH = 'https://www.youtube.com/watch?v=';
  var MUSIC = 'https://music.youtube.com/watch?v=';
  var LIST = 'https://www.youtube.com/playlist?list=';
  var THUMB = 'https://i.ytimg.com/vi/';

  // YouTube's embedded player needs a real web origin; it fails on file://.
  var isFile = location.protocol === 'file:';

  var cards = Array.prototype.slice.call(doc.querySelectorAll('.card[data-id]'));
  var tracks = cards.map(function (el) {
    return {
      el: el,
      id: el.getAttribute('data-id'),
      list: el.getAttribute('data-list'),
      title: el.getAttribute('data-title'),
      date: el.getAttribute('data-date'),
      dateText: el.getAttribute('data-date-text'),
      spotify: el.getAttribute('data-spotify'),
      apple: el.getAttribute('data-apple')
    };
  });

  var frame = $('player-frame');
  var iframe = $('player');
  var poster = $('poster');
  var posterImg = $('poster-img');
  var posterLabel = $('poster-label');
  var glow = $('np-glow');
  var section = $('listen');
  var current = 0;

  /* ----- Cover art fallback -----
     A missing maxresdefault.jpg comes back as a 120x90 placeholder (often
     without firing onerror), so check the decoded size as well. */
  function watchThumb(img) {
    var fallback = img.getAttribute('data-fallback');
    if (!fallback) return;
    function check() {
      if (img.naturalWidth > 0 && img.naturalWidth <= 120 && img.src !== fallback) {
        img.src = fallback;
      }
    }
    img.addEventListener('load', check);
    if (img.complete) check();
  }
  Array.prototype.forEach.call(doc.querySelectorAll('img[data-fallback]'), watchThumb);

  /* ----- Player ----- */
  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }
  function setHref(id, href) {
    var el = $(id);
    if (el) el.setAttribute('href', href);
  }

  function showPoster() {
    if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
    iframe = null;
    if (poster) poster.hidden = false;
  }

  function load(index, opts) {
    var t = tracks[index];
    if (!t) return;
    opts = opts || {};
    current = index;

    setText('np-title', t.title);
    setText('np-label', index === 0 ? 'Featured' : 'Now playing');
    var time = $('np-date');
    if (time) {
      time.textContent = t.dateText || '';
      if (t.date) time.setAttribute('datetime', t.date);
    }
    if (t.spotify) setHref('np-sp', t.spotify);
    if (t.apple) setHref('np-am', t.apple);
    setHref('np-yt', WATCH + t.id);
    setHref('np-ytm', MUSIC + t.id);
    setHref('np-list', LIST + t.list);
    if (glow) glow.src = THUMB + t.id + '/mqdefault.jpg';

    if (isFile || !iframe) {
      if (poster) {
        poster.href = WATCH + t.id;
        posterImg.src = THUMB + t.id + '/maxresdefault.jpg';
        posterImg.setAttribute('data-fallback', THUMB + t.id + '/hqdefault.jpg');
        posterLabel.textContent = 'Play ' + t.title + ' on YouTube (opens in a new tab)';
      }
    } else {
      iframe.title = 'YouTube player: ' + t.title + ' by Jacobrakai';
      iframe.src = EMBED + t.id + '?rel=0' + (opts.autoplay ? '&autoplay=1' : '');
    }

    tracks.forEach(function (other, i) {
      var on = i === index;
      other.el.classList.toggle('is-current', on);
      var cover = other.el.querySelector('[data-play]');
      if (cover) {
        if (on) cover.setAttribute('aria-current', 'true');
        else cover.removeAttribute('aria-current');
      }
    });

    if (opts.announce) setText('np-status', 'Now playing: ' + t.title);
  }

  if (tracks.length && frame) {
    if (isFile) {
      showPoster();
      var note = $('file-note');
      if (note) note.hidden = false;
    }
    if (iframe) {
      // If the embed can't be reached at all, fall back to the poster link.
      iframe.addEventListener('error', showPoster);
    }

    // Mark the newest release as current without touching the iframe src.
    tracks[0].el.classList.add('is-current');
    var firstCover = tracks[0].el.querySelector('[data-play]');
    if (firstCover) firstCover.setAttribute('aria-current', 'true');

    cards.forEach(function (card, index) {
      var cover = card.querySelector('[data-play]');
      if (!cover) return;
      cover.addEventListener('click', function (event) {
        // Let modified clicks open YouTube in a new tab as a normal link.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return;
        event.preventDefault();
        load(index, { autoplay: true, announce: true });
        if (section) section.scrollIntoView({ block: 'start' });
        var title = $('np-title');
        if (title) title.focus({ preventScroll: true });
      });
    });
  }

  /* ----- Scroll reveals ----- */
  var reveals = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var col = cards.indexOf(el);
        if (col > -1) el.style.transitionDelay = (col % 4) * 60 + 'ms';
        el.classList.add('is-in');
        io.unobserve(el);
        // Clear the stagger so it doesn't delay hover transitions later.
        setTimeout(function () { el.style.transitionDelay = ''; }, 1200);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ----- Marquee pause control ----- */
  var toggle = $('motion-toggle');
  var marquee = $('marquee');
  if (toggle && marquee) {
    toggle.addEventListener('click', function () {
      var paused = marquee.classList.toggle('is-paused');
      toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
      toggle.textContent = paused ? 'Play motion' : 'Pause motion';
    });
  }

  /* ----- Footer year ----- */
  var year = $('year');
  if (year) year.textContent = String(new Date().getFullYear());
}());
