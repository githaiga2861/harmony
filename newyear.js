/* Staff portal – New Year decor (Dec 27 – Jan 7, automatic).
   Preview: staff?season=newyear   Turn off for this tab: staff?season=none
   Purely decorative: it never touches data, forms or saving. */
(function () {
  try {
    var q = new URLSearchParams(location.search).get('season');
    if (q) sessionStorage.setItem('hlh_portal_season', q);
    var s = sessionStorage.getItem('hlh_portal_season');
    var d = new Date(), m = d.getMonth(), day = d.getDate();
    var inSeason = (m === 11 && day >= 27) || (m === 0 && day <= 7);
    if (s === 'none' || (!inSeason && s !== 'newyear')) return;
  } catch (e) { return; }

  var NY = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
  var TARGET = Date.UTC(NY, 0, 1, 8, 0, 0); /* midnight Jan 1, Pacific time */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 7.9L22.5 12l-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z"/></svg>';

  var css = '' +
    '.ny-grad-text{background:linear-gradient(135deg,#9A6F0A 0%,#E9CF83 40%,#C9A23F 65%,#F7E7B4 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}' +
    /* login */
    '#ny-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}' +
    '#auth-screen .auth-box{position:relative;z-index:1}' +
    '.ny-login-pill{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 auto 14px;width:max-content;padding:7px 16px;border-radius:999px;background:linear-gradient(135deg,#0E1A2E,#1C2C48);color:#F3DFA2;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;box-shadow:0 8px 22px rgba(14,26,46,.3),inset 0 0 0 1px rgba(233,207,131,.45)}' +
    '.ny-login-pill svg,.ny-top-pill svg{width:12px;height:12px;fill:#F3DFA2;animation:nyp 2.4s ease-in-out infinite}' +
    '.ny-login-pill b{font-weight:700;color:#E9CF83}' +
    '@keyframes nyp{0%,100%{transform:scale(.85);opacity:.8}50%{transform:scale(1.15);opacity:1}}' +
    /* topbar */
    '.ny-top-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:999px;background:linear-gradient(135deg,#0E1A2E,#1C2C48);color:#F3DFA2;font-size:11.5px;font-weight:600;letter-spacing:.06em;white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(233,207,131,.45)}' +
    '.ny-top-pill b{color:#E9CF83}' +
    '.topbar{position:relative}' +
    '.ny-top-line{position:absolute;left:0;right:0;bottom:-1px;height:2px;background:linear-gradient(90deg,transparent,#C9A23F 20%,#F7E7B4 50%,#C9A23F 80%,transparent);background-size:200% 100%;animation:nyline 6s linear infinite;pointer-events:none}' +
    '@keyframes nyline{to{background-position:-200% 0}}' +
    /* dashboard greeting */
    '.ny-banner{position:relative;overflow:hidden;display:flex;align-items:center;gap:22px;margin:0 0 20px;padding:20px 24px;border-radius:14px;background:radial-gradient(circle at 85% 20%,rgba(233,207,131,.18),transparent 45%),linear-gradient(135deg,#0E1A2E 0%,#16233B 60%,#1F2A3F 100%);color:#E9E4D8;box-shadow:0 12px 32px rgba(14,26,46,.22),inset 0 0 0 1px rgba(233,207,131,.3)}' +
    '.ny-banner .ny-yr{font-family:"DM Serif Display",Georgia,serif;font-size:54px;line-height:1;letter-spacing:.02em;flex:0 0 auto}' +
    '.ny-banner h3{margin:0 0 4px;font-family:"DM Serif Display",Georgia,serif;font-weight:400;font-size:21px;color:#FAF6EC}' +
    '.ny-banner p{margin:0;font-size:13.5px;line-height:1.55;color:#CFC8BA;max-width:640px}' +
    '.ny-banner .ny-cd{margin-left:auto;display:flex;gap:10px;flex:0 0 auto}' +
    '.ny-banner .ny-cd div{min-width:52px;text-align:center;padding:8px 6px;border-radius:10px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(233,207,131,.25)}' +
    '.ny-banner .ny-cd b{display:block;font-size:22px;font-weight:600;color:#F3DFA2;font-variant-numeric:tabular-nums;line-height:1.1}' +
    '.ny-banner .ny-cd small{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#A9A396}' +
    '.ny-banner .ny-x{position:absolute;top:8px;right:10px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(255,255,255,.08);color:#CFC8BA;font-size:14px;line-height:26px;cursor:pointer}' +
    '.ny-banner .ny-x:hover{background:rgba(255,255,255,.16);color:#fff}' +
    '.ny-banner .ny-spark{position:absolute;width:8px;height:8px;background:#E9CF83;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);animation:nyp 2.6s ease-in-out infinite;opacity:.8}' +
    '@media print{.ny-banner,.ny-top-pill,.ny-top-line,#ny-fx,.ny-login-pill{display:none!important}}' +
    '@media (prefers-reduced-motion:reduce){#ny-fx{display:none}.ny-login-pill svg,.ny-top-pill svg,.ny-top-line,.ny-banner .ny-spark{animation:none!important}}';

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  function pad(v) { return (v < 10 ? '0' : '') + v; }

  ready(function () {
    var st = document.createElement('style'); st.id = 'ny-style'; st.textContent = css; document.head.appendChild(st);

    /* ---- login screen ---- */
    var auth = document.getElementById('auth-screen');
    var box = auth && auth.querySelector('.auth-box');
    if (box) {
      var h2 = box.querySelector('h2');
      var pill = document.createElement('div'); pill.className = 'ny-login-pill';
      pill.innerHTML = STAR + 'Happy New Year <b>' + NY + '</b>';
      if (h2) box.insertBefore(pill, h2);
      if (!reduce) fireworks(auth);
    }

    /* ---- topbar pill + shimmer line ---- */
    var right = document.querySelector('.topbar-right');
    if (right) {
      var tp = document.createElement('span'); tp.className = 'ny-top-pill'; tp.title = 'Happy New Year from Harmony Living House';
      tp.innerHTML = STAR + 'Happy New Year <b>' + NY + '</b>';
      right.insertBefore(tp, right.firstChild);
      var tb = document.querySelector('.topbar');
      if (tb) { var ln = document.createElement('div'); ln.className = 'ny-top-line'; ln.setAttribute('aria-hidden', 'true'); tb.appendChild(ln); }
    }

    /* ---- dashboard greeting (dismissible for this session) ---- */
    var dash = document.getElementById('page-dashboard');
    var dismissed = false; try { dismissed = sessionStorage.getItem('hlh_ny_banner_x') === '1'; } catch (e) {}
    if (dash && !dismissed) {
      var b = document.createElement('div'); b.className = 'ny-banner'; b.setAttribute('role', 'note');
      var sparks = '';
      [[6, 18], [14, 70], [42, 12], [58, 82], [74, 30], [90, 66]].forEach(function (p, i) {
        sparks += '<span class="ny-spark" style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:-' + (i * 0.4) + 's"></span>';
      });
      b.innerHTML = sparks +
        '<div class="ny-yr ny-grad-text">' + NY + '</div>' +
        '<div><h3>Happy New Year from Harmony Living House</h3>' +
        '<p>Thank you for the care, patience and kindness you gave our residents this year. Here\u2019s to a safe, healthy and caring ' + NY + ' together.</p></div>' +
        '<div class="ny-cd" aria-live="polite"></div>' +
        '<button class="ny-x" type="button" title="Hide for now" aria-label="Hide New Year message">\u2715</button>';
      dash.insertBefore(b, dash.firstChild);
      b.querySelector('.ny-x').addEventListener('click', function () {
        b.remove(); try { sessionStorage.setItem('hlh_ny_banner_x', '1'); } catch (e) {}
      });
      var cd = b.querySelector('.ny-cd');
      var tick = function () {
        var ms = TARGET - Date.now();
        if (ms <= 0) { cd.innerHTML = '<div style="padding:10px 14px"><b>\u2728</b><small>Welcome ' + NY + '</small></div>'; return false; }
        var s = Math.floor(ms / 1000);
        cd.innerHTML = '<div><b>' + Math.floor(s / 86400) + '</b><small>Days</small></div>' +
          '<div><b>' + pad(Math.floor(s % 86400 / 3600)) + '</b><small>Hrs</small></div>' +
          '<div><b>' + pad(Math.floor(s % 3600 / 60)) + '</b><small>Min</small></div>' +
          '<div><b>' + pad(s % 60) + '</b><small>Sec</small></div>';
        return true;
      };
      if (tick()) { var iv = setInterval(function () { if (!document.body.contains(cd) || !tick()) clearInterval(iv); }, 1000); }
    }
  });

  /* gentle gold fireworks behind the login box; stops once the login screen is hidden */
  function fireworks(host) {
    var c = document.createElement('canvas'); c.id = 'ny-fx'; c.setAttribute('aria-hidden', 'true');
    host.insertBefore(c, host.firstChild);
    var x = c.getContext('2d'), DPR = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, rockets = [], sparks = [], next = 0;
    var PAL = ['#E9CF83', '#F7E7B4', '#C9A23F', '#FFFFFF', '#E7B8A3'];
    function size() { W = host.clientWidth; H = host.clientHeight; c.width = W * DPR; c.height = H * DPR; x.setTransform(DPR, 0, 0, DPR, 0, 0); }
    size(); window.addEventListener('resize', size);
    function frame(t) {
      if (!document.body.contains(c)) return;
      if (host.offsetParent === null || document.hidden) { setTimeout(function () { requestAnimationFrame(frame); }, 800); return; }
      x.clearRect(0, 0, W, H);
      if (t > next) {
        rockets.push({ x: W * (0.08 + Math.random() * 0.84), y: H + 10, ty: H * (0.1 + Math.random() * 0.35), v: 7 + Math.random() * 2.5, c: PAL[Math.floor(Math.random() * PAL.length)] });
        next = t + 1200 + Math.random() * 1600;
      }
      for (var i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i]; r.y -= r.v; r.v *= 0.985;
        x.globalAlpha = 0.85; x.fillStyle = r.c; x.fillRect(r.x - 1, r.y, 2, 8);
        if (r.y <= r.ty || r.v < 1.3) {
          var n = 50 + Math.floor(Math.random() * 24);
          for (var k = 0; k < n; k++) {
            var a = (k / n) * Math.PI * 2, sp = 1.5 + Math.random() * 2.6;
            sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1, c: Math.random() < 0.25 ? '#FFFFFF' : r.c });
          }
          rockets.splice(i, 1);
        }
      }
      for (var j = sparks.length - 1; j >= 0; j--) {
        var p = sparks[j]; p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.035; p.l -= 0.011;
        if (p.l <= 0) { sparks.splice(j, 1); continue; }
        x.globalAlpha = p.l * 0.9; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, 1.7, 0, 6.283); x.fill();
      }
      x.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
})();
