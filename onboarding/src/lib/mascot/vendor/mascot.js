// @ts-nocheck
// Vendored from brand/mascot-svg/mascot.js by util/vendor-mascot.mts.
// Do not edit; re-run the script instead.
/*!
 * mascot.js: Paper Boat controller for Helm / Overboard. No dependencies.
 *
 *   const boat = HelmMascot.mount(el, { state: 'idle' });
 *   await boat.set('working');                 // fold-swap into a new state
 *   await boat.play('overboard', { then: 'idle' }); // one-shot, then go back
 *   boat.lookAt(x, y); boat.blink(); boat.destroy();
 *
 * State art comes from window.HelmMascotStates (load mascot-states.js first)
 * or is fetched from `${base}${state}.svg`.
 */
(function (root) {
  'use strict';

  var VB_CX = 100, VB_CY = 128; // fold line, in viewBox units
  var uid = 0;
  var cache = {};
  var reduce = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var FLIP_X = { working: 1, loading: 1 }; // states entered with a sideways paper flip

  function injectCSS() {
    if (document.getElementById('helm-mascot-css')) return;
    var s = document.createElement('style');
    s.id = 'helm-mascot-css';
    s.textContent =
      '.hm-host{position:relative;display:inline-block}' +
      '.hm-host>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
      '.pb-hold,.pb-hold *{animation-play-state:paused!important}' +
      '.pb-js .blink .eyes-main .eye{animation:none!important}';
    document.head.appendChild(s);
  }

  function load(name, base) {
    var bundle = root.HelmMascotStates;
    if (bundle && bundle[name]) return Promise.resolve(bundle[name]);
    if (cache[name]) return cache[name];
    cache[name] = fetch(base + name + '.svg').then(function (r) {
      if (!r.ok) throw new Error('HelmMascot: no state "' + name + '"');
      return r.text();
    });
    return cache[name];
  }

  // Unique ids per instance so several inline copies can coexist.
  function instantiate(text) {
    // Helm onboarding: prebuilt element trees, no runtime parsing (Trusted Types).
    if (typeof text !== 'string' && root.HelmMascotBuild) return root.HelmMascotBuild(text);
    var tag = '--hm' + (++uid);
    text = text
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/\sid="([^"]+)"/g, ' id="$1' + tag + '"')
      .replace(/url\(#([^)]+)\)/g, 'url(#$1' + tag + ')')
      .replace(/href="#([^"]+)"/g, 'href="#$1' + tag + '"');
    var doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    var svg = document.importNode(doc.documentElement, true);
    svg.setAttribute('aria-hidden', 'true');
    svg.removeAttribute('role');
    return svg;
  }

  function anim(el, frames, opts) {
    if (!el || !el.animate) return Promise.resolve();
    var a = el.animate(frames, opts);
    return a.finished.then(function () { return a; }, function () { return a; });
  }

  function Mascot(host, opts) {
    opts = opts || {};
    injectCSS();
    this.host = host;
    this.base = opts.base || '';
    this.follow = opts.follow !== false;
    this.blinks = opts.blink !== false;
    this.onState = opts.onState || null;
    this.state = null;
    this.svg = null;
    this._busy = null;
    this._next = null;
    this._timers = [];
    this._look = { x: 0, y: 0, tx: 0, ty: 0, active: false, last: 0 };
    host.classList.add('hm-host');
    if (!host.getBoundingClientRect().width) host.style.width = '160px';
    if (!host.style.aspectRatio) host.style.aspectRatio = '1 / 1';
    if (!host.hasAttribute('role')) host.setAttribute('role', 'img');
    this._bind();
    if (opts.state) this.set(opts.state, { instant: true });
  }

  Mascot.prototype.set = function (name, o) {
    o = o || {};
    var self = this;
    if (name === this.state && !o.replay) return Promise.resolve();
    if (this._busy) {
      // keep only the most recent request
      this._next = [name, o];
      return this._busy;
    }
    this._busy = load(name, this.base).then(function (text) {
      return self._swap(name, text, o);
    }).then(function () {
      self._busy = null;
      if (self._next) {
        var n = self._next;
        self._next = null;
        return self.set(n[0], n[1]);
      }
    }, function (err) {
      self._busy = null;
      throw err;
    });
    return this._busy;
  };

  // Play a one-shot (or intro) state, then move on.
  Mascot.prototype.play = function (name, o) {
    o = o || {};
    var self = this;
    return this.set(name, { replay: true }).then(function () {
      var dur = parseFloat(self.svg.getAttribute('data-dur')) || 1;
      return new Promise(function (res) {
        self._timers.push(setTimeout(res, dur * 1000 + (o.hold || 600)));
      });
    }).then(function () {
      if (o.then) return self.set(o.then);
    });
  };

  Mascot.prototype._swap = function (name, text, o) {
    var self = this;
    var old = this.svg;
    var next = instantiate(text);
    if (this.blinks) next.classList.add('pb-js');
    var instant = o.instant || !old || reduce.matches;
    next.classList.add('pb-hold');
    this.host.appendChild(next);
    this.host.setAttribute('aria-label', (next.querySelector('title') || {}).textContent || name);
    this.svg = next;
    this.state = name;
    this._applyLook(true);
    var prev = this._prev;
    this._prev = name;

    if (instant) {
      if (old) {
        if (reduce.matches) {
          anim(next, [{ opacity: 0 }, { opacity: 1 }], { duration: 140 });
        }
        old.remove();
      }
      next.classList.remove('pb-hold');
      if (this.onState) this.onState(name);
      return Promise.resolve();
    }

    // Fold-swap: the old pose folds flat along a crease, the new pose unfolds
    // out of it with overshoot. Paper squash-and-stretch, no crossfades.
    var flipX = FLIP_X[name] || FLIP_X[prev] ? 1 : 0;
    var oldFx = old.querySelector('.fx');
    var newFx = next.querySelector('.fx');
    [oldFx, newFx].forEach(function (fx) {
      fx.style.transformOrigin = VB_CX + 'px ' + VB_CY + 'px';
    });
    var flat = flipX ? 'scale(0.04, 1.06)' : 'scale(1.1, 0.04)';
    var antic = flipX ? 'scale(1.06, 0.96)' : 'scale(1.07, 0.9)';
    var over = flipX ? 'translateY(-4px) scale(1.08, 0.97)' : 'translateY(-7px) scale(0.94, 1.12)';
    newFx.style.transform = flat;
    next.style.visibility = 'hidden';
    // props (wave, rope, confetti...) leave with the old pose and arrive after the unfold
    var oldProps = old.querySelectorAll(':scope>.back,:scope>.front');
    var newProps = next.querySelectorAll(':scope>.back,:scope>.front');
    for (var i = 0; i < oldProps.length; i++) anim(oldProps[i], [{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
    for (var j = 0; j < newProps.length; j++) newProps[j].style.opacity = '0';

    return anim(oldFx, [
      { transform: 'none', easing: 'cubic-bezier(.33,1,.68,1)' },
      { transform: antic, offset: 0.35, easing: 'cubic-bezier(.5,0,.75,0)' },
      { transform: 'translateY(-3px) ' + flat },
    ], { duration: 230, fill: 'forwards' }).then(function () {
      old.remove();
      next.style.visibility = '';
      for (var k = 0; k < newProps.length; k++) {
        (function (el) {
          anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 200, easing: 'ease-out', fill: 'backwards' }).then(function () { el.style.opacity = ''; });
        })(newProps[k]);
      }
      return anim(newFx, [
        { transform: flat, easing: 'cubic-bezier(.2,.9,.3,1)' },
        { transform: over, offset: 0.55, easing: 'cubic-bezier(.45,0,.55,1)' },
        { transform: flipX ? 'scale(0.98, 1.01)' : 'scale(1.03, 0.97)', offset: 0.8, easing: 'cubic-bezier(.45,0,.55,1)' },
        { transform: 'none' },
      ], { duration: 420 });
    }).then(function () {
      newFx.style.transform = '';
      next.classList.remove('pb-hold');
      if (self.onState) self.onState(name);
    });
  };

  // ---------------------------------------------------------------- eyes
  Mascot.prototype.lookAt = function (clientX, clientY) {
    var r = this.host.getBoundingClientRect();
    if (!r.width) return;
    var cx = r.left + r.width * 0.56, cy = r.top + r.height * 0.6;
    var dx = clientX - cx, dy = clientY - cy;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var k = Math.min(1, d / (r.width * 0.9));
    this._look.tx = (dx / d) * 4.6 * k;
    this._look.ty = (dy / d) * 3.2 * k;
    this._look.active = true;
    this._look.last = Date.now();
    this._kick();
  };

  Mascot.prototype._kick = function () {
    if (this._raf) return;
    var self = this;
    var step = function () {
      var L = self._look;
      var idle = Date.now() - L.last > 2200;
      if (idle) { L.tx = 0; L.ty = 0; }
      L.x += (L.tx - L.x) * 0.18;
      L.y += (L.ty - L.y) * 0.18;
      var settled = Math.abs(L.tx - L.x) < 0.02 && Math.abs(L.ty - L.y) < 0.02;
      self._applyLook(false);
      if (idle && settled) {
        L.active = false;
        self._applyLook(true);
        self._raf = null;
        return;
      }
      self._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  };

  // JS owns .look (and a small lean) while the cursor moves; when it rests,
  // the state's own glance animation takes over again.
  Mascot.prototype._applyLook = function (release) {
    if (!this.svg) return;
    var look = this.svg.querySelector('.look');
    var lean = this.svg.querySelector('.lean');
    var L = this._look;
    if (release || !L.active || reduce.matches) {
      if (look) look.style.removeProperty('translate');
      if (lean) lean.style.removeProperty('rotate');
      return;
    }
    if (look) look.style.setProperty('translate', L.x.toFixed(2) + 'px ' + L.y.toFixed(2) + 'px', 'important');
    if (lean) {
      lean.style.transformOrigin = '104px 150px';
      lean.style.setProperty('rotate', (L.x * 0.55).toFixed(2) + 'deg');
    }
  };

  Mascot.prototype.blink = function () {
    if (!this.svg || !this.svg.querySelector('.squash.blink')) return;
    var eyes = this.svg.querySelectorAll('.eyes-main .eye');
    var double = Math.random() < 0.18;
    var frames = [
      { scale: '1 1', easing: 'cubic-bezier(.32,0,.67,0)' },
      { scale: '1.1 0.08', offset: 0.4, easing: 'cubic-bezier(.33,1,.68,1)' },
      { scale: '1 1' },
    ];
    for (var i = 0; i < eyes.length; i++) {
      var a = eyes[i].animate(frames, { duration: 170, composite: 'replace' });
      if (double) eyes[i].animate(frames, { duration: 170, delay: 240 });
    }
  };

  Mascot.prototype._scheduleBlink = function () {
    var self = this;
    var t = setTimeout(function () {
      if (!reduce.matches && self.blinks && !document.hidden) self.blink();
      self._scheduleBlink();
    }, 2200 + Math.random() * 4200);
    this._blinkTimer = t;
  };

  Mascot.prototype._bind = function () {
    var self = this;
    this._onMove = function (e) { if (self.follow && !reduce.matches) self.lookAt(e.clientX, e.clientY); };
    root.addEventListener('pointermove', this._onMove, { passive: true });
    if (this.blinks) this._scheduleBlink();
  };

  Mascot.prototype.destroy = function () {
    root.removeEventListener('pointermove', this._onMove);
    clearTimeout(this._blinkTimer);
    this._timers.forEach(clearTimeout);
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this.svg) this.svg.remove();
    this.host.classList.remove('hm-host');
  };

  root.HelmMascot = {
    mount: function (el, opts) { return new Mascot(el, opts); },
    get states() { return (root.HelmMascotOrder || Object.keys(root.HelmMascotStates || {})).slice(); },
    version: '1.0.0',
  };
})(typeof window !== 'undefined' ? window : this);
