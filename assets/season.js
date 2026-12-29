/* Seasonal theme switch (runs before the page paints).
   Christmas: Nov 24 – Dec 26.  New Year: Dec 27 – Jan 7.  (automatic)
   Preview any time with ?season=christmas, ?season=newyear, or turn off with ?season=none (remembered for this tab). */
(function () {
  try {
    var q = new URLSearchParams(location.search).get('season');
    if (q) sessionStorage.setItem('hlh_season', q);
    var s = sessionStorage.getItem('hlh_season');
    if (!s || s === 'auto') {
      var d = new Date(), m = d.getMonth(), day = d.getDate();
      if ((m === 10 && day >= 24) || (m === 11 && day <= 26)) s = 'christmas';
      else if ((m === 11 && day >= 27) || (m === 0 && day <= 7)) s = 'newyear';
      else s = 'none';
    }
    if (s === 'christmas') document.documentElement.classList.add('xmas');
    if (s === 'newyear') document.documentElement.classList.add('ny');
  } catch (e) {}
})();
