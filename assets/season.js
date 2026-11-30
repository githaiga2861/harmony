/* Seasonal theme switch (runs before the page paints).
   Christmas runs Nov 24 – Dec 26 automatically.
   Preview any time with ?season=christmas, or turn off with ?season=none (remembered for this tab). */
(function () {
  try {
    var q = new URLSearchParams(location.search).get('season');
    if (q) sessionStorage.setItem('hlh_season', q);
    var s = sessionStorage.getItem('hlh_season');
    if (!s || s === 'auto') {
      var d = new Date(), m = d.getMonth(), day = d.getDate();
      s = ((m === 10 && day >= 24) || (m === 11 && day <= 26)) ? 'christmas' : 'none';
    }
    if (s === 'christmas') document.documentElement.classList.add('xmas');
  } catch (e) {}
})();
