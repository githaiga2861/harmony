// ══════════════════════════════════════════════════════════════
// APP CORE — reliability and speed improvements for the staff portal.
// Loaded after all other scripts. Nothing here changes the design;
// it makes saving safer and pages faster.
// ══════════════════════════════════════════════════════════════
(function () {
  'use strict';

  // ── 1. Report failed saves instead of showing "saved" ──
  let lastWriteError = null;      // { at, table, message }
  let lastClosedModal = null;     // { id, at }
  const SUCCESS_RE = /(saved|added|updated|recorded|deleted|removed|uploaded|✅)/i;

  function friendlyError(err) {
    const m = String((err && (err.message || err.details || err.hint)) || '');
    if (/fetch|network|Failed to fetch|NetworkError|Load failed/i.test(m)) return 'No internet connection';
    if (/duplicate key/i.test(m)) return 'This record already exists';
    if (/violates|null value|invalid input/i.test(m)) return 'Some information is missing or not valid';
    if (/permission|policy|JWT|row-level/i.test(m)) return 'The database refused the change';
    return m.slice(0, 120) || 'Unknown error';
  }

  window.__dbWriteListeners.push(function (table, res) {
    // Any write clears the short-term read caches for that table
    if (table === 'residents') residentsCache = null;
    if (table === 'notes') notesCache = null;
    if (res && !res.error) { if (lastWriteError && Date.now() - lastWriteError.at > 1500) lastWriteError = null; return; }
    if (res && res.error) {
      lastWriteError = { at: Date.now(), table, message: friendlyError(res.error) };
      console.error('[Harmony] Save failed on', table, res.error);
      setTimeout(showWriteError, 350);
    }
  });

  function showWriteError() {
    if (!lastWriteError || Date.now() - lastWriteError.at > 6000) return;
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = '⚠️ NOT SAVED: ' + lastWriteError.message + '. Your changes were not stored. Please try again.';
    el.style.display = 'block';
    el.style.background = '#b42318';
    try { clearTimeout(toastTimer); } catch (e) {}
    setTimeout(() => { el.style.display = 'none'; el.style.background = ''; }, 7000);
    // Re-open the form that was just closed so nothing typed is lost
    if (lastClosedModal && Date.now() - lastClosedModal.at < 6000) {
      const m = document.getElementById(lastClosedModal.id);
      if (m && !m.classList.contains('open')) m.classList.add('open');
    }
  }

  const origToast = window.toast;
  window.toast = function (msg) {
    if (lastWriteError && Date.now() - lastWriteError.at < 6000 && SUCCESS_RE.test(String(msg))) {
      showWriteError();
      return;
    }
    const el = document.getElementById('toast');
    if (el) el.style.background = '';
    return origToast.apply(this, arguments);
  };

  // ── 2. Unsaved-changes guard + remember the last closed form ──
  const dirty = new Set();
  document.addEventListener('input', e => {
    const m = e.target.closest && e.target.closest('.modal-overlay');
    if (m && m.id && e.isTrusted) dirty.add(m.id);
  }, true);
  const origOpen = window.openModal, origClose = window.closeModal;
  window.openModal = function (id) { dirty.delete(id); return origOpen.apply(this, arguments); };
  window.closeModal = function (id) {
    dirty.delete(id);
    lastClosedModal = { id, at: Date.now() };
    return origClose.apply(this, arguments);
  };
  // Clicking outside a form or pressing Esc asks before throwing away typed text
  document.addEventListener('click', e => {
    const ov = e.target;
    if (ov && ov.classList && ov.classList.contains('modal-overlay') && ov.classList.contains('open') && dirty.has(ov.id)) {
      if (!confirm('Close this form? What you typed has not been saved.')) {
        e.stopImmediatePropagation(); e.preventDefault();
      } else dirty.delete(ov.id);
    }
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = document.querySelector('.modal-overlay.open');
    if (open && dirty.has(open.id)) {
      if (!confirm('Close this form? What you typed has not been saved.')) { e.stopImmediatePropagation(); e.preventDefault(); }
      else dirty.delete(open.id);
    }
  }, true);
  window.addEventListener('beforeunload', e => {
    if ([...dirty].some(id => document.getElementById(id)?.classList.contains('open'))) { e.preventDefault(); e.returnValue = ''; }
  });

  // ── 3. No double saves: a second click while a save is running is ignored ──
  const SAVE_FNS = Object.keys(window).filter(k => /^(save|submit|record|confirm)[A-Z]/.test(k) && typeof window[k] === 'function');
  SAVE_FNS.forEach(name => {
    const orig = window[name];
    let running = false;
    window[name] = function () {
      if (running) return;
      const r = orig.apply(this, arguments);
      if (r && typeof r.then === 'function') {
        running = true;
        const btn = document.activeElement && document.activeElement.tagName === 'BUTTON' ? document.activeElement : null;
        if (btn) { btn.dataset.busy = '1'; btn.style.opacity = '.6'; btn.style.pointerEvents = 'none'; }
        const done = () => { running = false; if (btn) { delete btn.dataset.busy; btn.style.opacity = ''; btn.style.pointerEvents = ''; } };
        r.then(done, done);
      }
      return r;
    };
  });

  // ── 4. Faster pages: share one residents / notes load between parts of a page ──
  let residentsCache = null, notesCache = null;
  const CACHE_MS = 10000;
  const origGetResidents = window.getResidents, origGetNotes = window.getNotes;
  window.getResidents = function () {
    if (!residentsCache || Date.now() - residentsCache.at > CACHE_MS) {
      residentsCache = { at: Date.now(), p: origGetResidents().catch(e => { residentsCache = null; throw e; }) };
    }
    return residentsCache.p.then(list => list.map(r => Object.assign({}, r)));
  };
  window.getNotes = function () {
    if (!notesCache || Date.now() - notesCache.at > CACHE_MS) {
      notesCache = { at: Date.now(), p: origGetNotes().catch(e => { notesCache = null; throw e; }) };
    }
    return notesCache.p.then(list => list.slice());
  };

  // ── 5. Lighter background work ──
  // Maintenance banner: app.js skips polling while hidden; check right away on return
  if (typeof window.fetchMaintenanceState === 'function') {
    document.addEventListener('visibilitychange', () => { if (!document.hidden && typeof currentUser !== 'undefined' && currentUser) window.fetchMaintenanceState(); });
  }

  // Tell staff straight away when the connection drops or comes back
  window.addEventListener('offline', () => { try { origToast('📴 No internet connection — changes cannot be saved until you are back online.'); } catch (e) {} });
  window.addEventListener('online', () => { try { origToast('✅ Back online'); } catch (e) {} });

  // ── 6. Sign-out clears everything private from this browser tab ──
  if (typeof window.doLogout === 'function') {
    const origLogout = window.doLogout;
    window.doLogout = function () {
      try { sessionStorage.removeItem('hlh_web_pin'); } catch (e) {}
      residentsCache = null; notesCache = null;
      return origLogout.apply(this, arguments);
    };
  }
})();
