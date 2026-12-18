(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* 1. Floating code glyphs on the canvas background */
  var c = document.getElementById('bg'), x = c.getContext('2d'), W, H, dots = [];
  var chars = '01{}<>/;=+*#'.split('');
  function size() {
    W = c.width = innerWidth; H = c.height = innerHeight; dots = [];
    var n = Math.min(70, Math.floor(W * H / 18000));
    for (var i = 0; i < n; i++) {
      dots.push({ x: Math.random() * W, y: Math.random() * H, v: .2 + Math.random() * .6,
                  s: 12 + Math.random() * 10, ch: chars[i % chars.length] });
    }
  }
  function glyphColor() {
    return getComputedStyle(document.documentElement).getPropertyValue('--glyph').trim() || 'rgba(100,140,255,.2)';
  }
  var sparks = [];
  function burst(px, py, n, sp) {
    for (var i = 0; i < n && sparks.length < 260; i++) {
      var a = Math.random() * 6.283, v = (.4 + Math.random()) * sp;
      sparks.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: Math.random() < .5 });
    }
  }
  function frame() {
    x.clearRect(0, 0, W, H); x.fillStyle = glyphColor();
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      x.font = d.s + 'px "JetBrains Mono", monospace';
      x.fillText(d.ch, d.x, d.y);
      d.y -= d.v;
      if (d.y < -20) { d.y = H + 20; d.x = Math.random() * W; }
    }
    for (var si = sparks.length - 1; si >= 0; si--) {
      var sp = sparks[si];
      sp.x += sp.vx; sp.y += sp.vy; sp.vx *= .97; sp.vy = sp.vy * .97 + .015; sp.l -= .022;
      if (sp.l <= 0) { sparks.splice(si, 1); continue; }
      x.globalAlpha = sp.l; x.fillStyle = sp.c ? '#19e3b1' : '#2f8bff';
      x.beginPath(); x.arc(sp.x, sp.y, 1 + sp.l * 2, 0, 6.283); x.fill();
    }
    x.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(frame);
  }
  addEventListener('resize', size); size(); frame();

  /* 2. Months counter animation */
  var a = document.getElementById('months'), to = +a.dataset.to;
  if (!reduce) {
    var t0 = null; a.textContent = '0';
    requestAnimationFrame(function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1400, 1);
      a.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step); else a.textContent = to;
    });
  }

  /* 3. Typing effect for the tagline */
  var el = document.getElementById('typed');
  var lines = ['Skill BCA 1st Year Student', 'HRIT University', 'Content Creator', 'Video Editor', '12th Passed', 'Internship at Algohype'];
  if (!reduce && el) {
    var li = 0, ci = 0, del = false;
    (function tick() {
      var s = lines[li];
      el.textContent = s.slice(0, ci);
      if (!del && ci < s.length) { ci++; setTimeout(tick, 70); }
      else if (!del) { del = true; setTimeout(tick, 1400); }
      else if (ci > 0) { ci--; setTimeout(tick, 35); }
      else { del = false; li = (li + 1) % lines.length; setTimeout(tick, 300); }
    })();
  }
  /* 4. Sports tabs (Badminton / Hammer Throw) */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  function show(name, focus) {
    tabs.forEach(function (t) {
      var on = t.dataset.panel === name;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
      var p = document.getElementById('panel-' + t.dataset.panel);
      p.hidden = !on;
      p.classList.toggle('active', on);
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(t.dataset.panel); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        show(n.dataset.panel, true);
      }
    });
  });
  /* 5. Chip links scroll to their section */
  Array.prototype.forEach.call(document.querySelectorAll('a[data-target]'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var t = document.getElementById(a.dataset.target);
      if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  });
  /* 6. The big "A" built from tiny atoms; they spread out when the cursor is over it */
  var ac = document.getElementById('atom');
  if (ac) {
    var S = 200, dpr = Math.min(window.devicePixelRatio || 1, 2);
    ac.width = S * dpr; ac.height = S * dpr;
    var ax = ac.getContext('2d'); ax.scale(dpr, dpr);
    var parts = [], hover = false, touchTimer, mx = S / 2, my = S / 2, curX = S / 2, curY = S / 2, REPEL_R = 58;
    var cs = getComputedStyle(document.documentElement);
    var colA = cs.getPropertyValue('--amber').trim() || '#19e3b1';
    var colB = cs.getPropertyValue('--blue').trim() || '#2f8bff';

    function build() {
      var o = document.createElement('canvas'); o.width = o.height = S;
      var ox = o.getContext('2d');
      ox.fillStyle = '#000'; ox.textAlign = 'center'; ox.textBaseline = 'middle';
      ox.font = '700 130px "Space Grotesk", system-ui, sans-serif';
      ox.fillText('A', S / 2, S / 2 + 6);
      var d = ox.getImageData(0, 0, S, S).data; parts = [];
      for (var y = 0; y < S; y += 3) {
        for (var x = 0; x < S; x += 3) {
          if (d[(y * S + x) * 4 + 3] > 128) {
            parts.push({
              hx: x, hy: y,
              x: reduce ? x : S / 2 + (Math.random() - .5) * S * 1.6,
              y: reduce ? y : S / 2 + (Math.random() - .5) * S * 1.6,
              vx: 0, vy: 0, r: 1 + Math.random() * .9, c: Math.random() < .5,
              k: Math.random() * 6.283, s: .6 + Math.random() * .8
            });
          }
        }
      }
    }
    function draw(t) {
      ax.clearRect(0, 0, S, S);
      curX += (mx - curX) * .3; curY += (my - curY) * .3;
      var cx = S / 2, cy = S / 2, i, p;
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        var tx = p.hx + Math.cos(t / 650 + p.k) * 1.2, ty = p.hy + Math.sin(t / 590 + p.k) * 1.2;
        if (hover) {
          /* near the cursor the atoms are pushed away (expanded); everywhere else they pull in tight */
          var ddx = p.hx - curX, ddy = p.hy - curY, dd = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
          var inf = Math.max(0, 1 - dd / REPEL_R), sq = .07 * (1 - inf);
          tx = cx + (tx - cx) * (1 - sq); ty = cy + (ty - cy) * (1 - sq);
          if (inf > 0) {
            var push = 50 * Math.pow(inf, 1.3) * (.75 + .3 * p.s);
            tx += ddx / dd * push + Math.cos(t / 400 + p.k) * 3 * inf;
            ty += ddy / dd * push + Math.sin(t / 400 + p.k) * 3 * inf;
          }
          var ex = tx - cx, ey = ty - cy, el = Math.sqrt(ex * ex + ey * ey);
          if (el > 95) { tx = cx + ex / el * 95; ty = cy + ey / el * 95; }
        }
        p.vx = (p.vx + (tx - p.x) * .08) * .82;
        p.vy = (p.vy + (ty - p.y) * .08) * .82;
        p.x += p.vx; p.y += p.vy;
      }
      for (var pass = 0; pass < 2; pass++) {
        ax.fillStyle = pass ? colA : colB; ax.beginPath();
        for (i = 0; i < parts.length; i++) {
          p = parts[i]; if (p.c !== !!pass) continue;
          ax.moveTo(p.x + p.r, p.y); ax.arc(p.x, p.y, p.r, 0, 6.283);
        }
        ax.fill();
      }
    }
    function loop(t) { draw(t); requestAnimationFrame(loop); }
    function start() { build(); if (reduce) draw(0); else requestAnimationFrame(loop); }
    var fl = (document.fonts && document.fonts.load) ? document.fonts.load('700 130px "Space Grotesk"') : Promise.resolve();
    fl.then(start, start);

    if (!reduce) {
      function setCur(e) {
        var r = ac.getBoundingClientRect();
        mx = (e.clientX - r.left) / r.width * S; my = (e.clientY - r.top) / r.height * S;
      }
      ac.addEventListener('pointerenter', function (e) { hover = true; setCur(e); curX = mx; curY = my; });
      ac.addEventListener('pointermove', setCur);
      ac.addEventListener('pointerleave', function () { hover = false; });
      ac.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch') {
          hover = true; setCur(e); clearTimeout(touchTimer);
          touchTimer = setTimeout(function () { hover = false; }, 1400);
        }
      });
      ac.addEventListener('focus', function () { hover = true; mx = my = S / 2; });
      ac.addEventListener('blur', function () { hover = false; });
    }
  }

  /* 7. Text types itself out the first time it scrolls into view */
  function typeInto(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n, total = 0;
    while ((n = w.nextNode())) { nodes.push({ n: n, t: n.nodeValue }); total += n.nodeValue.length; }
    if (!total) return;
    el.style.minHeight = el.offsetHeight + 'px';
    nodes.forEach(function (o) { o.n.nodeValue = ''; });
    var caret = document.createElement('span'); caret.className = 'tcaret'; el.appendChild(caret);
    var dur = Math.min(1600, Math.max(500, total * 24)), t0 = null;
    requestAnimationFrame(function f(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), left = Math.round(total * p);
      nodes.forEach(function (o) {
        var k = Math.max(0, Math.min(o.t.length, left));
        o.n.nodeValue = o.t.slice(0, k); left -= k;
      });
      if (p < 1) requestAnimationFrame(f); else { caret.remove(); el.style.minHeight = ''; }
    });
  }
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); typeInto(e.target); }
      });
    }, { threshold: 0.2 });
    document.querySelectorAll(
      'main > section:not(.hero) :is(h2, h3, p, .tag, .fact small, .fact:not(.big) strong, .skill span, .where, .rung span)'
    ).forEach(function (el) { io.observe(el); });
  }
  /* 9. Scroll progress bar */
  var bar = document.getElementById('progress');
  function prog() {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(scrollY / max, 1) : 0) + ')';
  }
  addEventListener('scroll', prog, { passive: true }); addEventListener('resize', prog); prog();

  /* 10. Reveal blocks as they arrive, draw heading underlines and the timeline line */
  var heads = document.querySelectorAll('main h2'), tl = document.querySelector('.timeline');
  if (reduce || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(heads, function (h) { h.classList.add('in'); });
    if (tl) tl.classList.add('line-in');
  } else {
    var hio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add(e.target === tl ? 'line-in' : 'in'); hio.unobserve(e.target); }
      });
    }, { threshold: .4 });
    Array.prototype.forEach.call(heads, function (h) { hio.observe(h); });
    if (tl) hio.observe(tl);

    var rvs = Array.prototype.filter.call(document.querySelectorAll('.fact, .skill-group, .sbca, .step, .tabs'), function (el) {
      var r = el.getBoundingClientRect();
      return r.height > 0 && r.top > innerHeight * .92;
    });
    rvs.forEach(function (el) { el.classList.add('rv'); });
    var rio = new IntersectionObserver(function (es) {
      var n = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; rio.unobserve(el);
        el.style.transitionDelay = (n++ * 90) + 'ms';
        el.classList.add('rv-in');
        setTimeout(function () { el.classList.remove('rv', 'rv-in'); el.style.transitionDelay = ''; }, 1300 + n * 90);
      });
    }, { threshold: .12 });
    rvs.forEach(function (el) { rio.observe(el); });
  }
  /* 11. Hammer throw: the thrower spins faster and faster, then lets go */
  var hc = document.getElementById('hammer');
  if (hc) {
    var hx = hc.getContext('2d'), HW = 600, HH = 340;
    var st = getComputedStyle(document.documentElement);
    var tok = function (n, d) { return st.getPropertyValue(n).trim() || d; };
    var cBlue = tok('--blue', '#2f8bff'), cTeal = tok('--amber', '#19e3b1'), cFg = tok('--fg', '#e6f4f1'),
        cMuted = tok('--muted', '#8ba6ae'), cLine = tok('--line', '#16303b'), cSurf = tok('--surface', '#0a1522');
    var CX = 190, CY = 268, RAD = 70, HAND = 78;
    var T_SPIN = 3.4, T_FLY = 1.4, T_REST = 1.0, T_ALL = T_SPIN + T_FLY + T_REST;
    var TH_END = 5 * Math.PI / 4;
    var A_TOTAL = 4 * T_SPIN + 11 * T_SPIN / 2.5, TH0 = TH_END - A_TOTAL;
    var trail = [];
    function angleAt(t) { var u = t / T_SPIN; return TH0 + 4 * t + 11 * T_SPIN * Math.pow(u, 2.5) / 2.5; }
    function proj(px, py, pz) { return { x: CX + px, y: CY - py * .95 + pz * .4, s: Math.max(.4, 1 + pz / 260) }; }
    function line(x1, y1, x2, y2, col, w, cap) {
      hx.strokeStyle = col; hx.lineWidth = w; hx.lineCap = cap || 'round';
      hx.beginPath(); hx.moveTo(x1, y1); hx.lineTo(x2, y2); hx.stroke();
    }
    function drawHammer(tm) {
      hx.clearRect(0, 0, HW, HH);
      /* throwing circle and landing sector */
      hx.strokeStyle = cLine; hx.lineWidth = 3; hx.setLineDash([]);
      hx.beginPath(); hx.ellipse(CX, CY + 2, 72, 25, 0, 0, 6.283); hx.stroke();
      hx.setLineDash([6, 8]); hx.lineWidth = 2;
      hx.beginPath(); hx.moveTo(CX + 60, CY - 8); hx.lineTo(HW + 60, CY - 170); hx.stroke();
      hx.beginPath(); hx.moveTo(CX + 58, CY + 18); hx.lineTo(HW + 60, CY + 40); hx.stroke();
      hx.setLineDash([]);

      var spinning = tm < T_SPIN, flying = !spinning && tm < T_SPIN + T_FLY;
      var tt = Math.min(tm, T_SPIN), th = angleAt(tt);
      var omega = 4 + 11 * Math.pow(tt / T_SPIN, 1.5);
      var bx = 0, by = 0, bz = 0, alpha = 1, ballOn = spinning || flying;
      if (spinning) {
        bx = RAD * Math.cos(th); bz = RAD * Math.sin(th); by = HAND + .3 * RAD * Math.cos(th);
        alpha = Math.min(1, tm / .3);
      } else if (flying) {
        var tau = tm - T_SPIN, vt = 15 * RAD * .42;
        bx = RAD * Math.cos(TH_END) + vt * -Math.sin(TH_END) * tau;
        bz = RAD * Math.sin(TH_END) + vt * Math.cos(TH_END) * .6 * tau;
        by = HAND + .3 * RAD * Math.cos(TH_END) + 140 * tau - 260 * tau * tau;
        alpha = 1 - Math.max(0, (tau - T_FLY * .6) / (T_FLY * .4));
      }
      var thUse = spinning || flying ? th : TH_END;
      var spinF = spinning ? omega / 15 : 0;
      var lean = -Math.cos(thUse) * 8 * spinF;
      var hand;
      if (spinning || flying) hand = { x: CX + 10 * Math.cos(thUse), y: CY - HAND * .95 + 4 * Math.sin(thUse) };
      else hand = { x: CX + 9, y: CY - 46 };
      var ball = proj(bx, by, bz);

      function thrower() {
        hx.fillStyle = 'rgba(0,0,0,.38)';
        hx.beginPath(); hx.ellipse(CX, CY + 5, 24, 7, 0, 0, 6.283); hx.fill();
        var hip = { x: CX, y: CY - 36 }, sh = { x: CX + lean, y: CY - 66 };
        var fx = 10 * Math.cos(thUse * .5);
        line(hip.x, hip.y, CX - fx, CY + 2, cFg, 5);
        line(hip.x, hip.y, CX + fx, CY - 1, cFg, 5);
        line(hip.x, hip.y, sh.x, sh.y, cBlue, 10);
        line(sh.x - 5, sh.y + 2, hand.x, hand.y, cBlue, 4);
        line(sh.x + 5, sh.y + 2, hand.x, hand.y, cBlue, 4);
        hx.fillStyle = cSurf; hx.strokeStyle = cTeal; hx.lineWidth = 3;
        hx.beginPath(); hx.arc(sh.x + lean * .2, CY - 80, 10, 0, 6.283); hx.fill(); hx.stroke();
      }
      function hammerBall() {
        if (!ballOn) { trail.length = 0; return; }
        trail.push({ x: ball.x, y: ball.y, s: ball.s });
        if (trail.length > 16) trail.shift();
        hx.globalAlpha = alpha;
        hx.fillStyle = 'rgba(0,0,0,.28)';
        hx.beginPath(); hx.ellipse(CX + bx, CY + bz * .4 + 4, 11 * ball.s, 4 * ball.s, 0, 0, 6.283); hx.fill();
        if (spinning || tm < T_SPIN + .15) line(hand.x, hand.y, ball.x, ball.y, cMuted, 1.8, 'butt');
        for (var i = 0; i < trail.length; i++) {
          var k = i / trail.length;
          hx.globalAlpha = alpha * k * .3; hx.fillStyle = cTeal;
          hx.beginPath(); hx.arc(trail[i].x, trail[i].y, 9 * trail[i].s * k, 0, 6.283); hx.fill();
        }
        hx.globalAlpha = alpha;
        var r = 10 * ball.s;
        var g = hx.createRadialGradient(ball.x - r * .35, ball.y - r * .35, r * .1, ball.x, ball.y, r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(.35, cTeal); g.addColorStop(1, '#0a5c4b');
        hx.fillStyle = g; hx.beginPath(); hx.arc(ball.x, ball.y, r, 0, 6.283); hx.fill();
        hx.globalAlpha = 1;
      }
      if (bz > 0) { thrower(); hammerBall(); } else { hammerBall(); thrower(); }
    }
    var hStart = null;
    function hloop(now) {
      if (hc.offsetParent !== null) {
        if (hStart === null) hStart = now;
        drawHammer(((now - hStart) / 1000) % T_ALL);
      } else { hStart = null; }
      requestAnimationFrame(hloop);
    }
    if (reduce) drawHammer(2.4); else requestAnimationFrame(hloop);
  }

  /* 12. Navigation: highlight the current section, show the back-to-top button */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.topnav a')), totop = document.getElementById('totop');
  function navState() {
    var edge = innerHeight * .35, cur = navLinks[0];
    navLinks.forEach(function (a) {
      var t = document.getElementById(a.dataset.target);
      if (t && t.getBoundingClientRect().top <= edge) cur = a;
    });
    navLinks.forEach(function (a) {
      a.classList.toggle('active', a === cur);
      if (a === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (totop) totop.classList.toggle('show', scrollY > 600);
  }
  addEventListener('scroll', navState, { passive: true }); addEventListener('resize', navState); navState();
  if (totop) totop.addEventListener('click', function () { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
})();


/* =====================================================================
   Assistant: a jelly slime that greets visitors and follows typed or
   spoken commands (scroll, switch tabs, open the university website)
   ===================================================================== */
(function () {
  var root = document.getElementById('agent');
  if (!root) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var blob = $('agent-blob'), canvas = blob.querySelector('canvas'), panel = $('agent-panel'),
      bubble = $('agent-bubble'), log = $('agent-log'), form = $('agent-form'), input = $('agent-input'),
      micBtn = $('agent-mic'), voiceBtn = $('agent-voice'), closeBtn = $('agent-close'), sugg = $('agent-suggest');
  var GREETING = 'Hello sir, how can I help you?';
  var GREETING_HI = 'नमस्ते सर, मैं आपकी क्या मदद कर सकता हूँ?';
  var SITE = 'https://hrituniversity.edu.in/';
  /* Paste your Cloudflare Worker address here to switch Claude on, for example
     'https://amritansh-assistant.your-name.workers.dev'. Leave it empty to use only the built-in commands.
     Never put the Anthropic API key in this file; it belongs in the Worker (see ai-worker/README.md). */
  var AI_ENDPOINT = '/api/chat';

  /* ---------- 1. The slime: a ring of springs that wobbles like jelly ---------- */
  var ctx = canvas.getContext('2d'), W = 120, H = 112, dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var cs = getComputedStyle(document.documentElement);
  var cA = cs.getPropertyValue('--amber').trim() || '#2cc4a3', cB = cs.getPropertyValue('--blue').trim() || '#3aa3d6';
  var N = 18, CX = 60, BASE = 100, RX = 40, RY = 34, CY = BASE - RY * 0.8;
  var pts = [], i;
  for (i = 0; i < N; i++) pts.push({ a: i / N * Math.PI * 2, o: 0, v: 0, f: 0 });
  var sy = 1, svy = 0, talkUntil = 0, listening = false, speaking = false;
  var px = -999, py = -999, nextIdle = 1200, nextBlink = 2500, blinkEnd = 0, nextTalkKick = 0, lastMoveKick = 0;

  function kick(s) {
    if (reduce) return;
    svy -= 0.05 * s;
    for (var k = 0; k < N; k++) pts[k].v += (Math.random() - 0.5) * 2.4 * s;
  }

  function draw(t) {
    var k, p;
    if (!reduce) {
      for (k = 0; k < N; k++) {
        p = pts[k];
        var l = pts[(k + N - 1) % N], r = pts[(k + 1) % N];
        p.f = 0.04 * (Math.sin(t / 650 + k * 0.9) * 1.6 - p.o) + 0.12 * ((l.o + r.o) / 2 - p.o);
      }
      for (k = 0; k < N; k++) { p = pts[k]; p.v = (p.v + p.f) * 0.955; p.o += p.v; }
      svy = (svy + (1 - sy) * 0.09) * 0.9; sy += svy;
      if (t > nextIdle) { kick(0.35); nextIdle = t + 2200 + Math.random() * 1800; }
      if ((speaking || t < talkUntil) && t > nextTalkKick) { kick(0.25); nextTalkKick = t + 260; }
    }
    var sx = 1 + (1 - sy) * 0.8, talking = speaking || t < talkUntil;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(CX, BASE); ctx.scale(sx, sy); ctx.translate(-CX, -BASE);

    /* puddle under the slime */
    ctx.fillStyle = 'rgba(44,196,163,.28)';
    ctx.beginPath(); ctx.ellipse(CX, BASE + 3, RX + 12, 5.5, 0, 0, 6.283); ctx.fill();

    /* body outline through the spring points, smoothed with curves */
    var xs = [], ys = [], a, rr;
    for (k = 0; k < N; k++) {
      a = pts[k].a; rr = pts[k].o;
      xs.push(CX + (RX + rr) * Math.cos(a));
      ys.push(CY + (RY + rr) * Math.sin(a) * (Math.sin(a) > 0 ? 0.8 : 1));
    }
    ctx.beginPath();
    ctx.moveTo((xs[N - 1] + xs[0]) / 2, (ys[N - 1] + ys[0]) / 2);
    for (k = 0; k < N; k++) {
      ctx.quadraticCurveTo(xs[k], ys[k], (xs[k] + xs[(k + 1) % N]) / 2, (ys[k] + ys[(k + 1) % N]) / 2);
    }
    ctx.closePath();
    var g = ctx.createLinearGradient(0, CY - RY, 0, BASE);
    g.addColorStop(0, '#6fe8c9'); g.addColorStop(0.55, cA); g.addColorStop(1, cB);
    ctx.globalAlpha = 0.96; ctx.fillStyle = g; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(3,17,26,.32)'; ctx.stroke();

    /* bubbles inside the slime */
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 1.2;
    var bt = reduce ? 0 : t;
    for (k = 0; k < 3; k++) {
      var by = BASE - 8 - ((bt * 0.012 + k * 11) % 34), bx = CX - 20 + k * 20 + Math.sin(bt / 900 + k) * 2;
      ctx.beginPath(); ctx.arc(bx, by, 2 + k * 0.8, 0, 6.283); ctx.stroke();
    }
    ctx.restore();

    /* shine */
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.ellipse(CX - 16, CY - 19, 10, 5.5, -0.5, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(CX - 28, CY - 7, 2.2, 0, 6.283); ctx.fill();

    /* eyes follow the pointer */
    var rect = canvas.getBoundingClientRect();
    var dx = px - (rect.left + rect.width * 0.5), dy = py - (rect.top + rect.height * 0.6);
    var dist = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(1, dist / 180);
    var ox = dx / dist * 2.6 * m, oy = dy / dist * 2.2 * m;
    if (t > nextBlink) { blinkEnd = t + 140; nextBlink = t + 3000 + Math.random() * 2500; }
    var es = t < blinkEnd ? 0.12 : 1;
    [-13, 13].forEach(function (ex) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(CX + ex, CY - 4, 7.5, 7.5 * es, 0, 0, 6.283); ctx.fill();
      if (es > 0.5) {
        ctx.fillStyle = '#03111a';
        ctx.beginPath(); ctx.arc(CX + ex + ox, CY - 4 + oy, 3.6, 0, 6.283); ctx.fill();
      }
    });

    /* mouth: smile, open while talking, round while listening */
    ctx.strokeStyle = '#03111a'; ctx.fillStyle = '#03111a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    if (talking) {
      ctx.beginPath(); ctx.ellipse(CX, CY + 13, 5, 2 + 4 * Math.abs(Math.sin(t / 110)), 0, 0, 6.283); ctx.fill();
    } else if (listening) {
      ctx.beginPath(); ctx.arc(CX, CY + 13, 3.6, 0, 6.283); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(CX, CY + 6, 8, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    }
    ctx.restore();
  }
  function loop(t) { draw(t); requestAnimationFrame(loop); }
  if (reduce) draw(0); else requestAnimationFrame(loop);

  addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
  blob.addEventListener('pointerenter', function () { kick(1.1); });
  blob.addEventListener('pointermove', function () {
    var t = performance.now();
    if (t - lastMoveKick > 140) { lastMoveKick = t; kick(0.3); }
  });
  blob.addEventListener('pointerdown', function () { kick(2.2); });

  /* ---------- 2. Typing text into bubbles and messages ---------- */
  function typeInto(el, text, done) {
    if (reduce) { el.textContent = text; if (done) done(); return; }
    var parts = (window.Intl && Intl.Segmenter)
      ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), function (x) { return x.segment; })
      : Array.from(text);
    var n = 0;
    talkUntil = Math.max(talkUntil, performance.now() + parts.length * 20 + 300);
    (function step() {
      n += 1; el.textContent = parts.slice(0, n).join(''); log.scrollTop = log.scrollHeight;
      if (n < parts.length) setTimeout(step, 20); else if (done) done();
    })();
  }
  function addMsg(who, text, link) {
    var d = document.createElement('div'); d.className = 'msg ' + who; log.appendChild(d);
    function finish() {
      if (link) {
        var a = document.createElement('a'); a.className = 'agent-link'; a.href = link.href; a.target = '_blank';
        a.rel = 'noopener noreferrer'; a.textContent = link.label;
        d.appendChild(document.createElement('br')); d.appendChild(a);
      }
      log.scrollTop = log.scrollHeight;
    }
    if (who === 'bot') typeInto(d, text, finish); else { d.textContent = text; finish(); }
  }

  /* ---------- 3. Speech: greeting and replies out loud ---------- */
  var synth = window.speechSynthesis || null, voiceOn = true, voice = null, voiceHi = null;
  var unlocked = false, pendingGreet = false, greetSpoken = false;
  function pickVoice() {
    if (!synth) return;
    var vs = synth.getVoices() || [];
    voice = vs.filter(function (v) { return /^en[-_]IN/i.test(v.lang); })[0] ||
            vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null;
    voiceHi = vs.filter(function (v) { return /^hi/i.test(v.lang); })[0] || null;
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; } else { voiceBtn.hidden = true; }
  function say(text, isGreeting) {
    if (!synth || !voiceOn) return;
    try {
      synth.cancel();
      var u = new SpeechSynthesisUtterance(text);
      var hindi = /[\u0900-\u097F]/.test(text), pick = hindi ? voiceHi : voice;
      if (pick) { u.voice = pick; u.lang = pick.lang; } else { u.lang = hindi ? 'hi-IN' : 'en-IN'; }
      u.rate = 1; u.pitch = 1.05;
      u.onstart = function () { speaking = true; if (isGreeting) greetSpoken = true; };
      u.onend = function () { speaking = false; };
      u.onerror = function (e) { speaking = false; if (isGreeting && e && e.error === 'not-allowed') pendingGreet = true; };
      synth.speak(u);
    } catch (err) { speaking = false; }
  }
  /* Browsers block speech until the visitor touches the page; the greeting plays on the first touch. */
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (pendingGreet && !greetSpoken) { pendingGreet = false; say(GREETING, true); }
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (n) { addEventListener(n, unlock, true); });
  voiceBtn.addEventListener('click', function () {
    voiceOn = !voiceOn;
    voiceBtn.textContent = 'Voice: ' + (voiceOn ? 'on' : 'off');
    voiceBtn.setAttribute('aria-pressed', String(voiceOn));
    if (!voiceOn && synth) { synth.cancel(); speaking = false; }
  });

  /* ---------- 4. Opening and closing ---------- */
  var open = false, bubbleTimer;
  function hideBubble() { bubble.hidden = true; clearTimeout(bubbleTimer); }
  function showBubble(text) {
    if (open) return;
    bubble.hidden = false; bubble.textContent = '';
    typeInto(bubble, text);
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(hideBubble, 11000);
  }
  function setOpen(v, focus) {
    open = v; panel.hidden = !v; blob.setAttribute('aria-expanded', String(v));
    if (v) { hideBubble(); if (focus !== false) input.focus({ preventScroll: true }); }
  }
  blob.addEventListener('click', function () { setOpen(!open); kick(1.6); });
  bubble.addEventListener('click', function () { setOpen(true); });
  closeBtn.addEventListener('click', function () { setOpen(false); blob.focus(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { setOpen(false); blob.focus(); } });

  /* ---------- 5. What the assistant can do ---------- */
  function go(sel) {
    var el = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function tab(name) { var b = $('tab-' + name); if (b) b.click(); }
  /* ---- Language: Hindi (Devanagari or Roman letters) gets Hindi answers, anything else English ---- */
  var DEV = /[ऀ-ॿ]/;
  var ROMAN_HI = /\b(kya|kaun|kaise|kahan|kitn[aei]|hai|hain|mujhe|mujhko|batao|bataiye|bataye|dikhao|dikhaiye|dikhaye|kholo|kholiye|karo|kijiye|aap|tum|apna|naam|umar|umr|upar|neeche|khel|shiksha|padhai|namaste|shukriya|dhanyawad|dhanyavad|madad|bolo|sampark|parichay|hunar|kaushal)\b/;
  var lang = 'en';
  function L(en, hi) { return lang === 'hi' ? hi : en; }

  var aliases = [
    [/photoshop|photo editing|फोटोशॉप|फोटो एडिट/, 'Adobe Photoshop and photo editing', 'Adobe Photoshop और फोटो एडिटिंग'],
    [/premiere|प्रीमियर/, 'Adobe Premiere', 'Adobe Premiere'],
    [/after effects|motion|आफ्टर इफ|एफ्टर इफ/, 'Adobe After Effects', 'Adobe After Effects'],
    [/capcut|कैपकट|कैप कट/, 'CapCut', 'CapCut'],
    [/canva|कैनवा/, 'Canva', 'Canva'],
    [/wordpress|वर्डप्रेस/, 'WordPress', 'WordPress'],
    [/\bexcel\b|एक्सेल/, 'Excel', 'Excel'],
    [/\bseo\b|एसईओ|एस ई ओ/, 'SEO (executive, analyst and tools)', 'SEO (एग्ज़ीक्यूटिव, एनालिस्ट और टूल्स)'],
    [/google ads|adwords|गूगल ऐड|गूगल एड/, 'Google Ads (AdWords)', 'Google Ads (AdWords)'],
    [/video|वीडियो/, 'video editing with CapCut, Premiere and After Effects', 'CapCut, Premiere और After Effects के साथ वीडियो एडिटिंग'],
    [/\bsales\b|सेल्स|बिक्री/, 'sales', 'सेल्स'],
    [/data|डेटा/, 'data analysis', 'डेटा एनालिसिस'],
    [/\bweb\b|developer|developing|वेब(?!साइट)|डेवलप/, 'web development with WordPress', 'WordPress के साथ वेब डेवलपमेंट'],
    [/social media|सोशल मीडिया/, 'social media management', 'सोशल मीडिया मैनेजमेंट'],
    [/content|writer|writing|कंटेंट|कंटेन्ट|राइटर|लेखन/, 'content creation and content writing', 'कंटेंट क्रिएशन और कंटेंट राइटिंग'],
    [/marketing|advertis|मार्केटिंग|विज्ञापन/, 'digital marketing and advertisements', 'डिजिटल मार्केटिंग और विज्ञापन'],
    [/graphic|design|ग्राफिक|डिज़ाइन|डिजाइन/, 'graphic design', 'ग्राफिक डिज़ाइन'],
    [/microsoft|office|माइक्रोसॉफ्ट|ऑफिस/, 'Microsoft 365', 'Microsoft 365']
  ];
  var HELP = 'I can take you to a section (skills, education, sports, Skill BCA), switch the sports tab (badminton or hammer throw), open the HRIT University website, or answer questions about Amritansh. You can type, or press Speak and say it. You can also ask in Hindi.';
  var HELP_HI = 'मैं आपको किसी भी सेक्शन पर ले जा सकता हूँ (स्किल्स, एजुकेशन, स्पोर्ट्स, स्किल बीसीए), स्पोर्ट्स का टैब बदल सकता हूँ (बैडमिंटन या हैमर थ्रो), HRIT यूनिवर्सिटी की वेबसाइट खोल सकता हूँ, और अमृतांश के बारे में सवालों के जवाब दे सकता हूँ। आप टाइप कर सकते हैं, या Speak दबाकर बोल सकते हैं।';

  function scrollTop() { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
  function scrollBottom() { scrollTo({ top: document.documentElement.scrollHeight, behavior: reduce ? 'auto' : 'smooth' }); }

  function decide(t) {
    var T = function (en, hi) { return (en && en.test(t)) || (hi && hi.test(t)); };
    if (T(/^(hi+|hello|hey|namaste|good (morning|afternoon|evening))\b/, /^(नमस्ते|नमस्कार|हेलो|हैलो|हलो|हाय|प्रणाम)/)) return { reply: L(GREETING, GREETING_HI), local: true };
    if (T(/\b(thanks|thank|shukriya|dhanyawad|dhanyavad)\b/, /धन्यवाद|शुक्रिया|थैंक/)) return { reply: L("You're welcome, sir. Tell me if you need anything else.", 'आपका स्वागत है सर। और कुछ चाहिए तो बताइए।'), local: true };
    if (T(/\b(help|commands?|what can you do|madad|options)\b/, /मदद|सहायता|क्या कर सकते|क्या क्या कर/)) return { reply: L(HELP, HELP_HI), local: true };
    if (T(/\b(mute|be quiet|voice off|chup)\b|stop (talking|speaking)/, /आवाज.{0,2} ?बंद|चुप|म्यूट|वॉइस बंद/))
      return { reply: L('Okay sir, my voice is off. I will keep answering in text.', 'ठीक है सर, मेरी आवाज़ बंद है। मैं अब सिर्फ़ लिखकर जवाब दूँगा।'), run: function () { if (voiceOn) voiceBtn.click(); }, local: true };
    if (T(/\b(unmute|voice on)\b|start speaking/, /आवाज.{0,2} ?चालू|अनम्यूट|वॉइस चालू/))
      return { reply: L('Voice is on again.', 'आवाज़ फिर से चालू है।'), run: function () { if (!voiceOn) voiceBtn.click(); }, local: true };
    if (T(/\b(close|bye|goodbye|exit)\b/, /बंद करो|अलविदा|बाय|चैट बंद/))
      return { reply: L('Goodbye sir. Tap me whenever you need help.', 'अलविदा सर। जब ज़रूरत हो, मुझ पर टैप कीजिए।'), run: function () { setOpen(false); }, local: true };
    if (T(/your name|who are you|what are you/, /तुम्हारा नाम|आपका नाम|तुम कौन|आप कौन/))
      return { reply: L("I am the assistant on Amritansh Kaushik's website. I can guide you around the page and answer questions about him.", 'मैं अमृतांश कौशिक की वेबसाइट का असिस्टेंट हूँ। मैं आपको वेबसाइट घुमा सकता हूँ और उनके बारे में सवालों के जवाब दे सकता हूँ।') };
    if (T(/\b(website|site|official|link)\b/, /वेबसाइट|साइट|लिंक/) && T(/\b(hrit|university|college)\b/, /एचआरआईटी|यूनिवर्सिटी|विश्वविद्यालय|कॉलेज/))
      return { reply: L('Here is the official HRIT University website.', 'यह रही HRIT यूनिवर्सिटी की आधिकारिक वेबसाइट।'), link: { href: SITE, label: L('Open HRIT University website', 'HRIT यूनिवर्सिटी की वेबसाइट खोलें') } };
    if (T(/hammer|throw/, /हैमर|हथौड़ा|थ्रो/)) return { reply: L('Hammer throw: Amritansh took part in the state championship in Banaras in 2024. Opening that tab.', 'हैमर थ्रो: अमृतांश ने 2024 में बनारस में हुई स्टेट चैंपियनशिप में हिस्सा लिया था। वह टैब खोल रहा हूँ।'), run: function () { tab('hammer'); go('#sports'); } };
    if (T(/badminton|shuttle|racket/, /बैडमिंटन|शटल|रैकेट/)) return { reply: L('Badminton: second place at Bareilly Mandal in 2025. Opening that tab.', 'बैडमिंटन: 2025 में बरेली मंडल में दूसरा स्थान। वह टैब खोल रहा हूँ।'), run: function () { tab('badminton'); go('#sports'); } };
    if (T(/\b(sport|sports|khel|medal|trophy|athlete|game|games)\b/, /खेल|खिलाड़ी|खिलाडी|मेडल|पदक|स्पोर्ट/)) return { reply: L('Two sports: badminton, runner-up at Bareilly Mandal in 2025, and hammer throw at state level in Banaras in 2024. Here is the sports section.', 'दो खेल: बैडमिंटन में 2025 में बरेली मंडल में उपविजेता, और हैमर थ्रो में 2024 में बनारस में स्टेट लेवल पर हिस्सा। यह रहा स्पोर्ट्स सेक्शन।'), run: function () { go('#sports'); } };
    if (T(/(algohype|algo hype).{0,30}(website|site|link)|(website|site|link).{0,30}(algohype|algo hype)/, /एल्गोहाइप.{0,20}(वेबसाइट|साइट|लिंक)/)) return { reply: L('Here is the official website of The Algohype.', 'यह रही The Algohype की आधिकारिक वेबसाइट।'), link: { href: 'https://thealgohype.com/', label: L('Open The Algohype website', 'The Algohype की वेबसाइट खोलें') } };
    if (T(/algohype|algo hype|experience|worked|company|interned|\bintern\b|(did|done|completed|has).{0,20}internship/, /एल्गोहाइप|अनुभव|एक्सपीरियंस|कंपनी/)) return { reply: L('Amritansh completed a three-month internship at The Algohype. Here is his work experience.', 'अमृतांश ने The Algohype में तीन महीने की इंटर्नशिप पूरी की है। यह रहा उनका वर्क एक्सपीरियंस।'), run: function () { go('#experience'); } };
    if (T(/visitor|visitors|guest ?book|who (came|visited)|sign the book|how many (people|visits)/, /विज़िटर|विजिटर|मेहमान|कौन आया|कितने लोग/)) return { reply: L('This is the visitor book. You can sign it and see who else has visited.', 'यह विज़िटर बुक है। आप इसमें साइन कर सकते हैं और देख सकते हैं कि और कौन आया।'), run: function () { go('#visitors'); } };
    if (T(/skill bca|internship|timing|timings|semester|offline/, /स्किल बीसीए|स्किल बी सी ए|इंटर्नशिप|टाइमिंग|सेमेस्टर|ऑफलाइन|क्लास/)) return { reply: L('Skill BCA is a normal BCA degree with internships from the first semester. Classes are offline, from 7:30 to 9:30 AM, so students can go to a job or internship afterwards.', 'स्किल बीसीए एक सामान्य बीसीए डिग्री है, जिसमें पहले सेमेस्टर से ही इंटर्नशिप मिलती है। क्लासेस ऑफलाइन होती हैं, सुबह 7:30 से 9:30 बजे तक, ताकि उसके बाद स्टूडेंट जॉब या इंटर्नशिप पर जा सके।'), run: function () { go('.sbca'); } };
    for (var k = 0; k < aliases.length; k++) {
      if (aliases[k][0].test(t)) {
        return { reply: L('Yes sir, ' + aliases[k][1] + ' is on his skills list. I have scrolled to the skills section.', 'जी सर, ' + aliases[k][2] + ' उनकी स्किल लिस्ट में है। मैं स्किल्स सेक्शन तक ले आया हूँ।'), run: function () { go('#skills'); } };
      }
    }
    if (T(/\b(skill|skills|tools|software|expertise|abilities|ability|kaam|hunar|kaushal)\b/, /स्किल|कौशल|हुनर|टूल|सॉफ्टवेयर|काबिलियत|योग्यताएँ/)) {
      var n = document.querySelectorAll('.skill').length;
      return { reply: L('Amritansh lists ' + n + ' skills across design, video, content, marketing and SEO, and web and data. Taking you to the skills section.', 'अमृतांश की ' + n + ' स्किल्स हैं, जो डिज़ाइन, वीडियो, कंटेंट, मार्केटिंग और SEO, और वेब और डेटा में बँटी हैं। स्किल्स सेक्शन पर ले जा रहा हूँ।'), run: function () { go('#skills'); } };
    }
    if (T(/\b(education|study|studies|college|degree|qualification|12th|twelfth|shiksha|padhai|course|hrit|university)\b/, /शिक्षा|पढ.{0,2}ाई|कॉलेज|डिग्री|बारहवीं|12वीं|विश्वविद्यालय|यूनिवर्सिटी|एचआरआईटी|कोर्स|एजुकेशन/))
      return { reply: L('He passed 12th and is now in the first year of Skill BCA at HRIT University. Taking you to the education section.', 'उन्होंने 12वीं पास की है और अब HRIT यूनिवर्सिटी में स्किल बीसीए के पहले वर्ष में हैं। एजुकेशन सेक्शन पर ले जा रहा हूँ।'), run: function () { go('#education'); } };
    if (T(/back to top|go to top|scroll up|\btop\b|\bhome\b|\bupar\b/, /ऊपर|होम/)) return { reply: L('Going back to the top.', 'सबसे ऊपर ले जा रहा हूँ।'), run: scrollTop };
    if (T(/scroll down|bottom|neeche/, /नीचे|आखिर/)) return { reply: L('Taking you to the bottom of the page.', 'पेज के सबसे नीचे ले जा रहा हूँ।'), run: scrollBottom };
    if (T(/\b(age|old|umar|umr)\b/, /उम्र|आयु|कितने साल/)) return { reply: L('His age is not listed on this website. I can tell you about his skills, internship, education or sports.', 'उनकी उम्र इस वेबसाइट पर नहीं लिखी है। मैं उनकी स्किल्स, इंटर्नशिप, शिक्षा या खेल के बारे में बता सकता हूँ।') };
    if (T(/\b(contact|email|mail|phone|number|whatsapp|hire|call|sampark|message)\b/, /संपर्क|सम्पर्क|फोन|ईमेल|नंबर|व्हाट्सएप|व्हाट्सऐप|संदेश|मैसेज/)) return { reply: L('Amritansh has not published a phone number or email, but you can send him a message with the contact form. Taking you there.', 'अमृतांश ने फोन नंबर या ईमेल नहीं दिया है, लेकिन आप कॉन्टैक्ट फ़ॉर्म से उन्हें संदेश भेज सकते हैं। वहाँ ले जा रहा हूँ।'), run: function () { go('#contact'); } };
    if (T(/\b(about|who is|introduce|introduction|intro|profile|amritansh|kaun|himself|parichay)\b/, /बारे में|परिचय|कौन है|कौन हैं|प्रोफाइल|अमृतांश/))
      return { reply: L('Amritansh Kaushik is a Skill BCA student at HRIT University. He works in design, video editing, SEO and digital marketing, completed a three-month internship at The Algohype, was runner-up in badminton at Bareilly Mandal in 2025, and took part in the state hammer throw event in Banaras in 2024.', 'अमृतांश कौशिक HRIT यूनिवर्सिटी में स्किल बीसीए के छात्र हैं। वे डिज़ाइन, वीडियो एडिटिंग, SEO और डिजिटल मार्केटिंग में काम करते हैं, The Algohype में तीन महीने की इंटर्नशिप कर चुके हैं, 2025 में बरेली मंडल में बैडमिंटन में उपविजेता रहे, और 2024 में बनारस में स्टेट हैमर थ्रो में हिस्सा लिया।') };
    return { reply: L('Sorry sir, I did not understand that. You can say things like show skills, open the sports career, or open the HRIT website.', 'माफ़ कीजिए सर, मैं यह समझ नहीं पाया। आप कह सकते हैं: स्किल्स दिखाओ, स्पोर्ट्स करियर खोलो, या HRIT की वेबसाइट खोलो।') };
  }

  var convo = [];
  var ACTIONS = {
    skills: function () { go('#skills'); }, education: function () { go('#education'); }, sports: function () { go('#sports'); },
    skill_bca: function () { go('.sbca'); }, experience: function () { go('#experience'); }, visitors: function () { go('#visitors'); }, contact: function () { go('#contact'); },
    hammer: function () { tab('hammer'); go('#sports'); }, badminton: function () { tab('badminton'); go('#sports'); },
    top: scrollTop, bottom: scrollBottom
  };
  function respond(r, viaVoice) {
    addMsg('bot', r.reply, r.link);
    convo.push({ role: 'assistant', content: r.reply });
    say(r.reply);
    if (r.run) setTimeout(r.run, 350);
    if (r.link && !viaVoice && !r.ai) { try { window.open(r.link.href, '_blank', 'noopener'); } catch (err) { /* the link in the reply still works */ } }
  }
  function fromAI(data, fallback) {
    if (!data || typeof data.reply !== 'string' || !data.reply) return fallback;
    var r = { reply: data.reply, ai: true };
    if (data.action === 'hrit_site') r.link = { href: SITE, label: L('Open HRIT University website', 'HRIT यूनिवर्सिटी की वेबसाइट खोलें') };
    else if (data.action === 'algohype_site') r.link = { href: 'https://thealgohype.com/', label: L('Open The Algohype website', 'The Algohype की वेबसाइट खोलें') };
    else if (ACTIONS[data.action]) r.run = ACTIONS[data.action];
    return r;
  }
  /* Ask Claude through the Worker; if anything fails, the built-in answer is used instead. */
  function askAI(fallback, viaVoice) {
    var d = document.createElement('div');
    d.className = 'msg bot thinking'; d.setAttribute('role', 'status'); d.setAttribute('aria-label', 'The assistant is thinking');
    d.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(d); log.scrollTop = log.scrollHeight;
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(AI_ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: convo.slice(-10) }), signal: ctl ? ctl.signal : undefined
    })
      .then(function (res) { if (!res.ok) throw new Error('bad status'); return res.json(); })
      .then(function (data) { clearTimeout(to); d.remove(); respond(fromAI(data, fallback), viaVoice); })
      .catch(function () { clearTimeout(to); d.remove(); respond(fallback, viaVoice); });
  }

  function handle(text, viaVoice) {
    text = (text || '').trim();
    if (!text) return;
    setOpen(true, false);
    addMsg('user', text);
    convo.push({ role: 'user', content: text });
    var t = text.toLowerCase().replace(/[\u0964\u0965]/g, ' ').replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ').replace(/\s+/g, ' ').trim();
    lang = (DEV.test(text) || ROMAN_HI.test(t)) ? 'hi' : 'en';
    var r = decide(t);
    /* Short fixed commands ("show skills", "open HRIT website", "voice off") stay instant and free.
       Longer questions go to Claude when it is switched on, and Claude can also move the page. */
    var short = t.split(' ').length <= 4;
    if (AI_ENDPOINT && !(r.local || (short && (r.run || r.link)))) askAI(r, viaVoice); else respond(r, viaVoice);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value; input.value = '';
    handle(v, false);
  });
  ['Show skills', 'Sports career', 'Education', 'Internship', 'Open HRIT website', 'About Amritansh', 'स्किल्स दिखाओ', 'अमृतांश के बारे में बताओ'].forEach(function (label) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.addEventListener('click', function () { handle(label, false); });
    sugg.appendChild(b);
  });

  /* ---------- 6. Voice input ---------- */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, micLang = 'en-IN';
  var langBtn = $('agent-lang');
  if (!SR) langBtn.hidden = true;
  langBtn.addEventListener('click', function () {
    micLang = micLang === 'en-IN' ? 'hi-IN' : 'en-IN';
    langBtn.textContent = micLang === 'hi-IN' ? 'Mic: हिन्दी' : 'Mic: English';
  });
  function micUI() { micBtn.textContent = listening ? 'Listening' : 'Speak'; micBtn.classList.toggle('on', listening); }
  if (!SR) { micBtn.hidden = true; }
  micBtn.addEventListener('click', function () {
    if (listening && rec) { rec.stop(); return; }
    if (synth) { synth.cancel(); speaking = false; }
    try {
      rec = new SR(); rec.lang = micLang; rec.interimResults = false; rec.maxAlternatives = 1;
      rec.onresult = function (e) { handle(e.results[0][0].transcript, true); };
      rec.onerror = function (e) {
        listening = false; micUI();
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed')
          addMsg('bot', 'The microphone is blocked here. Please allow microphone access in your browser, or type your request.');
        else if (e.error === 'no-speech') addMsg('bot', 'I did not hear anything. Please try again.');
      };
      rec.onend = function () { listening = false; micUI(); };
      rec.start(); listening = true; micUI();
    } catch (err) { listening = false; micUI(); }
  });

  /* ---------- 7. Greet the visitor on load ---------- */
  var g = document.createElement('div'); g.className = 'msg bot'; g.textContent = GREETING; log.appendChild(g);
  var g2 = document.createElement('div'); g2.className = 'msg bot'; g2.textContent = 'आप हिंदी में भी पूछ सकते हैं। Hindi mic: tap "Mic: English" to switch it to हिन्दी.'; log.appendChild(g2);
  setTimeout(function () {
    showBubble(GREETING);
    say(GREETING, true);
    kick(1.8);
    setTimeout(function () { if (!greetSpoken && !unlocked) pendingGreet = true; }, 1500);
  }, 900);
})();

/* Show how many skills each group holds */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.skill-group'), function (g) {
    var tag = g.querySelector('.tag'), n = g.querySelectorAll('.skill').length;
    if (!tag || !n) return;
    var c = document.createElement('span'); c.className = 'count'; c.textContent = n;
    tag.appendChild(c);
  });
})();

/* Visitor book: talks to the Python backend (/api). Without the backend the form stays switched off. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('vb-form');
  if (!form) return;
  var API = '/api', PAGE = 12, shown = 0, total = 0, busy = false;
  var list = $('vb-list'), more = $('vb-more'), statusEl = $('vb-status'), submit = $('vb-submit');
  var nameIn = $('vb-name'), cityIn = $('vb-city'), msgIn = $('vb-msg');

  function num(id, n) { $(id).textContent = typeof n === 'number' ? n.toLocaleString('en-IN') : '-'; }
  function status(text, bad) { statusEl.textContent = text || ''; statusEl.classList.toggle('bad', !!bad); }
  function fieldErr(id, text) { $(id).textContent = text || ''; }
  function ago(iso) {
    var t = new Date(iso).getTime(), s = (Date.now() - t) / 1000;
    if (!isFinite(t)) return '';
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago';
    return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  function addRow(v) {
    var li = el('li', 'vb-item');
    li.appendChild(el('span', 'vb-av', (v.name || '?').trim().charAt(0).toUpperCase()));
    var body = el('div', 'vb-body'), top = el('div', 'vb-top');
    top.appendChild(el('strong', '', v.name));
    if (v.city) top.appendChild(el('span', 'vb-city', v.city));
    top.appendChild(el('time', 'vb-time', ago(v.created_at)));
    body.appendChild(top);
    if (v.message) body.appendChild(el('div', 'vb-msg', v.message));
    li.appendChild(body); list.appendChild(li);
  }
  function showEmpty(text) { list.textContent = ''; list.appendChild(el('li', 'vb-empty', text)); more.hidden = true; }

  function offline() {
    showEmpty('The visitor book needs the Python backend. It is switched off here because this page is not running through the backend.');
    [nameIn, cityIn, msgIn, submit].forEach(function (c) { c.disabled = true; });
    status('Visitor book is offline on this page.', true);
  }

  function load(reset) {
    if (busy) return Promise.resolve();
    busy = true;
    var offset = reset ? 0 : shown;
    return fetch(API + '/visitors?limit=' + PAGE + '&offset=' + offset, { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('status'); return r.json(); })
      .then(function (d) {
        if (reset) { list.textContent = ''; shown = 0; }
        d.visitors.forEach(addRow); shown += d.visitors.length; total = d.signed;
        num('vb-visits', d.visits); num('vb-today', d.today); num('vb-signed', d.signed);
        if (!shown) showEmpty('No one has signed yet. Be the first.');
        more.hidden = shown >= total;
      })
      .catch(function () { if (!shown) showEmpty('Could not load the visitor book. Please try again later.'); })
      .then(function () { busy = false; });
  }

  function countVisit() {
    var done = false;
    try { done = sessionStorage.getItem('vb-counted') === '1'; } catch (e) { /* storage blocked: count again */ }
    if (done) return Promise.resolve();
    return fetch(API + '/visit', { method: 'POST' })
      .then(function (r) { if (r.ok) { try { sessionStorage.setItem('vb-counted', '1'); } catch (e) { /* ignore */ } } })
      .catch(function () { /* the count is optional */ });
  }

  msgIn.addEventListener('input', function () { $('vb-count').textContent = msgIn.value.length + ' / 200'; });
  more.addEventListener('click', function () { load(false); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    fieldErr('vb-name-err'); fieldErr('vb-msg-err'); status('');
    var name = nameIn.value.trim();
    if (!name) { fieldErr('vb-name-err', 'Please enter your name.'); nameIn.focus(); return; }
    submit.disabled = true; submit.textContent = 'Signing';
    fetch(API + '/visitors', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, city: cityIn.value.trim(), message: msgIn.value.trim(), website: $('vb-site').value })
    })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { ok: r.ok, status: r.status, body: b }; }); })
      .then(function (res) {
        if (res.ok) {
          status('Thank you, ' + name + '. You are now in the visitor book.');
          form.reset(); $('vb-count').textContent = '0 / 200';
          return load(true);
        }
        if (res.status === 422 && res.body.fields) {
          fieldErr('vb-name-err', res.body.fields.name || ''); fieldErr('vb-msg-err', res.body.fields.message || res.body.fields.city || '');
          status('Please fix the highlighted fields.', true);
        } else if (res.status === 429) status('You have signed too many times from this connection. Please try again later.', true);
        else status('Could not save your entry. Please try again.', true);
      })
      .catch(function () { status('Could not reach the server. Please try again.', true); })
      .then(function () { submit.disabled = false; submit.textContent = 'Sign the book'; });
  });

  fetch(API + '/health', { headers: { Accept: 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error('no backend'); return r.json(); })
    .then(function (h) { if (!h || h.status !== 'ok') throw new Error('no backend'); return countVisit(); })
    .then(function () { return load(true); })
    .catch(offline);
})();

/* Contact form: posts to the Python backend (/api/contact). Without the backend the form stays switched off. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('ct-form');
  if (!form) return;
  var nameIn = $('ct-name'), emailIn = $('ct-email'), msgIn = $('ct-msg'), submit = $('ct-submit'), st = $('ct-status');
  function status(t, bad) { st.textContent = t || ''; st.classList.toggle('bad', !!bad); }
  function err(id, t) { $(id).textContent = t || ''; }
  msgIn.addEventListener('input', function () { $('ct-count').textContent = msgIn.value.length + ' / 2000'; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err('ct-name-err'); err('ct-email-err'); err('ct-msg-err'); status('');
    var name = nameIn.value.trim(), email = emailIn.value.trim(), message = msgIn.value.trim(), bad = false;
    if (!name) { err('ct-name-err', 'Please enter your name.'); bad = true; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { err('ct-email-err', 'Please enter a valid email address.'); bad = true; }
    if (message.length < 5) { err('ct-msg-err', 'Please write at least 5 characters.'); bad = true; }
    if (bad) { form.querySelector('.err:not(:empty)').parentNode.querySelector('input,textarea').focus(); return; }
    submit.disabled = true; submit.textContent = 'Sending';
    fetch('/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, email: email, message: message, website: $('ct-site').value })
    })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { ok: r.ok, status: r.status, body: b }; }); })
      .then(function (res) {
        if (res.ok) { status('Thank you, ' + name + '. Your message has been sent.'); form.reset(); $('ct-count').textContent = '0 / 2000'; return; }
        if (res.status === 422 && res.body.fields) {
          err('ct-name-err', res.body.fields.name); err('ct-email-err', res.body.fields.email); err('ct-msg-err', res.body.fields.message);
          status('Please fix the highlighted fields.', true);
        } else if (res.status === 429) status('You have sent several messages already. Please try again later.', true);
        else status('Could not send your message. Please try again.', true);
      })
      .catch(function () { status('Could not reach the server. Please try again.', true); })
      .then(function () { submit.disabled = false; submit.textContent = 'Send message'; });
  });

  fetch('/api/health', { headers: { Accept: 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
    .then(function (h) { if (!h || h.status !== 'ok') throw new Error('x'); })
    .catch(function () {
      [nameIn, emailIn, msgIn, submit].forEach(function (c) { c.disabled = true; });
      status('The contact form needs the Python backend. It is switched off on this page.', true);
    });
})();
