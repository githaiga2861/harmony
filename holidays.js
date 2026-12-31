/* Staff portal – automatic public-holiday greetings (US federal + Washington State).
   Dates are worked out every year from the calendar, in Washington (Pacific) time.
   Preview any holiday:   staff?holiday=mlk | presidents | memorial | juneteenth | july4 | labor |
                          veterans | thanksgiving | heritage | christmas
   Turn off for this tab: staff?holiday=none
   New Year (Dec 27 – Jan 7) is handled by newyear.js, so this file stays quiet then.
   Purely decorative: it never touches data, forms or saving. */
(function () {
  'use strict';

  /* ---------- date in Washington ---------- */
  function waToday() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
      var o = {}; parts.forEach(function (p) { o[p.type] = +p.value; });
      return { y: o.year, m: o.month - 1, d: o.day };
    } catch (e) { var n = new Date(); return { y: n.getFullYear(), m: n.getMonth(), d: n.getDate() }; }
  }
  /* nth weekday (0=Sun..6=Sat) of month; n = -1 means last */
  function nthDow(y, m, dow, n) {
    if (n > 0) { var first = new Date(y, m, 1).getDay(); return 1 + ((dow - first + 7) % 7) + (n - 1) * 7; }
    var lastDay = new Date(y, m + 1, 0).getDate(), lastDow = new Date(y, m, lastDay).getDay();
    return lastDay - ((lastDow - dow + 7) % 7);
  }

  /* ---------- icons (line style) ---------- */
  var I = {
    dove: '<path d="M3 15c3 0 5-1 7-4 1.5-2.2 3.5-4 6-4 1.7 0 3 1 4 2l-3 1c0 5-4 9-10 9-2 0-3.5-.8-4-2"/><path d="M10 11c-1-2-1-4 0-6 1.5 1 2.5 2.5 3 4"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    poppy: '<circle cx="12" cy="10" r="2"/><path d="M12 8c-1-3-5-3-5 0 0 2 2 3 5 2M12 8c1-3 5-3 5 0 0 2-2 3-5 2M10.5 11.5C8 13 8 16 10.5 16c1.2 0 1.5-2 1.5-4M13.5 11.5C16 13 16 16 13.5 16c-1.2 0-1.5-2-1.5-4M12 16v5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    hands: '<path d="M7 11V6a1.5 1.5 0 013 0v4M10 10V4.5a1.5 1.5 0 013 0V10M13 10V6a1.5 1.5 0 013 0v6c0 4-2.5 7-6 7-2.5 0-4-1.5-5.5-4L3 11.5a1.5 1.5 0 012.5-1.6L7 12"/>',
    medal: '<path d="M8 3h8l-2 6h-4z"/><circle cx="12" cy="15" r="5"/><path d="M12 12.5l.9 1.8 2 .3-1.5 1.4.4 2L12 17l-1.8 1 .4-2-1.5-1.4 2-.3z"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19L14 10"/>',
    feather: '<path d="M20 4c-6 0-12 4-13 12l-2 4"/><path d="M20 4c0 7-4 13-11 13M9 12h6M11 8h6"/>',
    tree: '<path d="M12 3l4 5h-2l3 4h-2l3 4H6l3-4H7l3-4H8z"/><path d="M12 16v4"/>'
  };

  /* ---------- holiday table ---------- */
  function holidayFor(t) {
    var y = t.y, m = t.m, d = t.d;
    var tg = nthDow(y, 10, 4, 4); /* Thanksgiving: 4th Thursday of November */
    var list = [
      { id: 'mlk', m: 0, d: nthDow(y, 0, 1, 3), icon: 'dove', tone: 'navy',
        title: 'Honoring Dr. Martin Luther King Jr.',
        text: 'Today we remember his legacy of dignity, equality and service, the same values at the heart of caring for every resident.', pill: 'MLK Day' },
      { id: 'presidents', m: 1, d: nthDow(y, 1, 1, 3), icon: 'star', tone: 'patriot',
        title: 'Happy Presidents\u2019 Day',
        text: 'Wishing our team a good Presidents\u2019 Day. Thank you for keeping care steady and residents comfortable today.', pill: 'Presidents\u2019 Day' },
      { id: 'memorial', m: 4, d: nthDow(y, 4, 1, -1), icon: 'poppy', tone: 'memorial',
        title: 'Remembering those who gave all',
        text: 'This Memorial Day we pause to honor the men and women who died while serving our country, and the families who carry their memory.', pill: 'Memorial Day' },
      { id: 'juneteenth', m: 5, d: 19, icon: 'star', tone: 'juneteenth',
        title: 'Commemorating Juneteenth',
        text: 'Today marks the end of slavery in the United States. We reflect on freedom, resilience and the dignity owed to every person.', pill: 'Juneteenth' },
      { id: 'july4', m: 6, d: 4, icon: 'flag', tone: 'patriot',
        title: 'Happy Fourth of July',
        text: 'Wishing everyone a safe and happy Independence Day. Please keep residents comfortable, hydrated and calm during the evening fireworks.', pill: 'Independence Day' },
      { id: 'labor', m: 8, d: nthDow(y, 8, 1, 1), icon: 'hands', tone: 'gold',
        title: 'Happy Labor Day',
        text: 'A day to celebrate the work that keeps our home running. Thank you for every shift, every meal and every kind word you give our residents.', pill: 'Labor Day' },
      { id: 'veterans', m: 10, d: 11, icon: 'medal', tone: 'patriot',
        title: 'Thank you, veterans',
        text: 'Today we honor all who have served in the United States Armed Forces, including the veterans and military families in our own community.', pill: 'Veterans Day' },
      { id: 'thanksgiving', m: 10, d: tg, icon: 'leaf', tone: 'autumn',
        title: 'Happy Thanksgiving',
        text: 'We are grateful for our residents, their families and for you. Thank you for bringing warmth and care to this home every day.', pill: 'Thanksgiving' },
      { id: 'heritage', m: 10, d: tg + 1, icon: 'feather', tone: 'earth',
        title: 'Native American Heritage Day',
        text: 'Washington State honors the cultures, history and contributions of Native American peoples, including the tribes of our own region.', pill: 'Native American Heritage Day' },
      { id: 'christmas', m: 11, d: 24, icon: 'tree', tone: 'christmas',
        title: 'Merry Christmas Eve',
        text: 'Wishing our residents, families and team a peaceful Christmas Eve. Thank you for making this home feel like home tonight.', pill: 'Christmas Eve' },
      { id: 'christmas', m: 11, d: 25, icon: 'tree', tone: 'christmas',
        title: 'Merry Christmas',
        text: 'Thank you for spending part of your Christmas caring for our residents. Your kindness is the best gift this home receives.', pill: 'Merry Christmas' }
    ];
    for (var i = 0; i < list.length; i++) if (list[i].m === m && list[i].d === d) return list[i];
    return null;
  }

  /* ---------- decide what (if anything) to show ---------- */
  var t = waToday(), h = null, q = null;
  try {
    q = new URLSearchParams(location.search).get('holiday');
    if (q) sessionStorage.setItem('hlh_portal_holiday', q);
    q = sessionStorage.getItem('hlh_portal_holiday');
  } catch (e) {}
  if (q === 'none') return;
  if (q) {
    /* preview: find the named holiday in this year's table */
    for (var mm = 0; mm < 12 && !h; mm++) for (var dd = 1; dd <= 31 && !h; dd++) {
      var c = holidayFor({ y: t.y, m: mm, d: dd }); if (c && c.id === q) h = c;
    }
  } else {
    var nySeason = (t.m === 11 && t.d >= 27) || (t.m === 0 && t.d <= 7);
    if (nySeason) return;
    h = holidayFor(t);
  }
  if (!h) return;

  var TONES = {
    navy:      ['#0E1A2E', '#2F4A78', '#C9A23F'],
    patriot:   ['#14284B', '#B22234', '#C9D4E8'],
    memorial:  ['#1F2633', '#9B1C22', '#C9A23F'],
    juneteenth:['#1B2A4A', '#B3262E', '#C9A23F'],
    gold:      ['#3A2E12', '#C9A23F', '#F3DFA2'],
    autumn:    ['#4A2A12', '#C46A2B', '#E8B04B'],
    earth:     ['#3B2A1E', '#9C5B32', '#3E7C74'],
    christmas: ['#123524', '#A3202C', '#C9A23F']
  };
  var c1 = TONES[h.tone][0], c2 = TONES[h.tone][1], c3 = TONES[h.tone][2];
  function svg(name, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[name] + '</svg>'; }

  var css = '' +
    ':root{--hol-1:' + c1 + ';--hol-2:' + c2 + ';--hol-3:' + c3 + '}' +
    '.hol-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:999px;background:var(--hol-1);color:#fff;font-size:11.5px;font-weight:600;letter-spacing:.05em;white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}' +
    '.hol-pill svg{width:13px;height:13px;color:var(--hol-3)}' +
    '.hol-line{position:absolute;left:0;right:0;bottom:-1px;height:2px;background:linear-gradient(90deg,transparent,var(--hol-2) 18%,var(--hol-3) 50%,var(--hol-2) 82%,transparent);pointer-events:none}' +
    '.topbar{position:relative}' +
    '.hol-login{display:flex;justify-content:center;margin:0 0 14px}' +
    '.hol-card{position:relative;overflow:hidden;display:flex;align-items:center;gap:18px;margin:0 0 20px;padding:18px 48px 18px 22px;border-radius:14px;background:var(--surface,#fff);border:1px solid var(--border,#e1e4e9);box-shadow:0 6px 20px rgba(15,21,32,.06)}' +
    '.hol-card::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,var(--hol-2),var(--hol-3))}' +
    '.hol-ico{flex:0 0 auto;width:52px;height:52px;border-radius:14px;display:grid;place-items:center;background:var(--hol-1);color:var(--hol-3);box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)}' +
    '.hol-ico svg{width:26px;height:26px}' +
    '.hol-card h3{margin:0 0 3px;font-family:"DM Serif Display",Georgia,serif;font-weight:400;font-size:20px;color:var(--text,#0f1520)}' +
    '.hol-card p{margin:0;font-size:13.5px;line-height:1.55;color:var(--text2,#5b6474);max-width:720px}' +
    '.hol-mark{position:absolute;right:-18px;bottom:-26px;width:130px;height:130px;color:var(--hol-2);opacity:.07;pointer-events:none}' +
    '.hol-x{position:absolute;top:10px;right:10px;width:26px;height:26px;border-radius:50%;border:0;background:var(--surface2,#f7f8fa);color:var(--text2,#5b6474);font-size:13px;line-height:26px;cursor:pointer}' +
    '.hol-x:hover{background:var(--surface3,#eef0f4)}' +
    '[data-theme="dark"] .hol-card{box-shadow:0 6px 20px rgba(0,0,0,.35)}' +
    '[data-theme="dark"] .hol-mark{opacity:.12}' +
    '@media print{.hol-card,.hol-pill,.hol-line,.hol-login{display:none!important}}';

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var st = document.createElement('style'); st.id = 'hol-style'; st.textContent = css; document.head.appendChild(st);
    var pillHTML = svg(h.icon) + h.pill;

    /* login screen */
    var box = document.querySelector('#auth-screen .auth-box');
    if (box) {
      var h2 = box.querySelector('h2');
      var w = document.createElement('div'); w.className = 'hol-login';
      w.innerHTML = '<span class="hol-pill">' + pillHTML + '</span>';
      if (h2) box.insertBefore(w, h2);
    }

    /* top bar */
    var right = document.querySelector('.topbar-right');
    if (right) {
      var p = document.createElement('span'); p.className = 'hol-pill'; p.title = h.title; p.innerHTML = pillHTML;
      right.insertBefore(p, right.firstChild);
      var tb = document.querySelector('.topbar');
      if (tb) { var ln = document.createElement('div'); ln.className = 'hol-line'; ln.setAttribute('aria-hidden', 'true'); tb.appendChild(ln); }
    }

    /* dashboard greeting (hide with ✕ until next sign-in) */
    var key = 'hlh_hol_x_' + h.id + '_' + t.y;
    var hidden = false; try { hidden = sessionStorage.getItem(key) === '1'; } catch (e) {}
    var dash = document.getElementById('page-dashboard');
    if (dash && !hidden) {
      var card = document.createElement('div'); card.className = 'hol-card'; card.setAttribute('role', 'note');
      card.innerHTML = svg(h.icon, 'hol-mark') +
        '<div class="hol-ico">' + svg(h.icon) + '</div>' +
        '<div><h3>' + h.title + '</h3><p>' + h.text + '</p></div>' +
        '<button class="hol-x" type="button" title="Hide for now" aria-label="Hide holiday message">\u2715</button>';
      dash.insertBefore(card, dash.firstChild);
      card.querySelector('.hol-x').addEventListener('click', function () {
        card.remove(); try { sessionStorage.setItem(key, '1'); } catch (e) {}
      });
    }
  });
})();
