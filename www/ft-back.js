// BT Fit Track: Android hardware/gesture back-button navigation via @capacitor/app (Capacitor 6).
// - Closes open viewers, bottom sheets, panels, and sub-screens first (matching the app's own Back buttons).
// - Switches back to the Home tab when pressed from another top-level tab.
// - Only exits the app on a double back press from the Home screen (or Login screen).
(function () {
  'use strict';
  var cap = window.Capacitor;
  var native = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  var CapApp = native && cap.Plugins && cap.Plugins.App ? cap.Plugins.App : null;
  if (!CapApp) return;

  var lastExit = 0, toastEl = null, toastT = 0;

  function visible(el) {
    if (!el || el.classList.contains('hidden')) return false;
    var s = window.getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return false;
    return !!(el.offsetParent !== null || s.position === 'fixed');
  }

  function lastVisible(root, selector) {
    if (!root) return null;
    var list = root.querySelectorAll(selector);
    for (var i = list.length - 1; i >= 0; i--) {
      if (visible(list[i])) return list[i];
    }
    return null;
  }

  function click(el) {
    if (!el) return false;
    try { el.click(); return true; } catch (e) { return false; }
  }

  function showExitToast() {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'ftBackToast';
      toastEl.setAttribute('role', 'status');
      toastEl.textContent = 'Press back again to exit';
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:9999;background:rgba(20,20,20,.92);color:#fff;padding:10px 18px;border-radius:999px;font:500 14px/1.2 system-ui,-apple-system,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.35);pointer-events:none;opacity:0;transition:opacity .18s ease';
      document.body.appendChild(toastEl);
    }
    toastEl.style.opacity = '1';
    clearTimeout(toastT);
    toastT = setTimeout(function () { if (toastEl) toastEl.style.opacity = '0'; }, 2000);
  }

  function handleOverlay() {
    var ftcView = document.getElementById('ftc_view');
    if (visible(ftcView)) {
      if (!click(ftcView.querySelector('[data-ftc="vclose"]'))) ftcView.remove();
      return true;
    }
    var ftcOv = document.getElementById('ftc_ov');
    if (visible(ftcOv)) {
      if (!click(ftcOv.querySelector('[data-ftc="close"]'))) ftcOv.remove();
      return true;
    }
    var dcm = lastVisible(document, '[data-dcm="cancel"]');
    if (dcm) return click(dcm);

    var dialogs = document.querySelectorAll('[role="dialog"], .cmov, #cm_ov, #cm_sh, #sh_ov');
    for (var i = dialogs.length - 1; i >= 0; i--) {
      var d = dialogs[i];
      if (!visible(d)) continue;
      var btn = lastVisible(d, '[data-cm="svback"], [data-cm="sclose"], [data-cm="closep"], [data-cm="close"], [data-ftc="close"], [aria-label="Close"], [aria-label="Back"]');
      if (btn) return click(btn);
      d.remove();
      return true;
    }

    var notes = document.getElementById('notes');
    if (visible(notes)) { notes.classList.add('hidden'); return true; }

    var logp = document.getElementById('logp');
    if (visible(logp)) {
      var lClose = lastVisible(logp, '[data-k="close"], [aria-label="Close"], .back2, .back');
      if (lClose) click(lClose);
      else logp.classList.add('hidden');
      return true;
    }

    return false;
  }

  function handleBack() {
    // 1. Close top-most modal / sheet / viewer / inline dropdown
    if (handleOverlay()) return true;

    // 2. Close / step back inside #cpanel overlay
    var cpanel = document.getElementById('cpanel');
    if (visible(cpanel)) {
      var cb = lastVisible(cpanel, '.back2, .cback, [data-k="back"], [data-k="nback"], [data-k="close"], [data-mt="home"]');
      if (cb) return click(cb);
      cpanel.classList.add('hidden');
      return true;
    }

    // 3. Login / Signup screen is a root screen
    var auth = document.getElementById('auth');
    if (visible(auth)) return false;

    // 4. Trainer app
    var trainer = document.getElementById('trainer');
    if (visible(trainer)) {
      var tb = lastVisible(document.getElementById('tmain'), '.back2, .back, .cback');
      if (tb) return click(tb);
      var tOn = document.querySelector('#tnav button.on');
      if (tOn && tOn.dataset.tt !== 'home') {
        var tHome = document.querySelector('#tnav button[data-tt="home"]');
        if (tHome) return click(tHome);
      }
      return false; // on Trainer Home
    }

    // 5. Client: Community tab
    var compage = document.getElementById('compage');
    if (visible(compage)) {
      var cmBack = lastVisible(compage, '[data-cm="svback"], [data-cm="sclose"], [data-cm="closep"], [data-cm="back"], .back, .back2');
      if (cmBack) return click(cmBack);
      var cHome1 = document.querySelector('#nav button[data-t="home"]');
      if (cHome1) return click(cHome1);
      return false;
    }

    // 6. Client: My Trainer tab
    var mtpage = document.getElementById('mtpage');
    if (visible(mtpage)) {
      var mtBack = lastVisible(mtpage, '.back2, .back, [data-mt="home"], [data-mt="go:home"]');
      if (mtBack) return click(mtBack);
      var cHome2 = document.querySelector('#nav button[data-t="home"]');
      if (cHome2) return click(cHome2);
      return false;
    }

    // 7. Client: Profile & Settings pages (#life)
    var life = document.getElementById('life');
    if (visible(life)) {
      var csBack = lastVisible(life, '.cback');
      if (csBack) return click(csBack);
      var pBack = document.getElementById('back');
      if (visible(pBack)) return click(pBack);
      var cHome3 = document.querySelector('#nav button[data-t="home"]');
      if (cHome3) return click(cHome3);
      return false;
    }

    // 8. Client: Home tools (#htool: Daily Workout, Assessments, Body Comp, etc.)
    var htool = document.getElementById('htool');
    if (visible(htool)) {
      var inner = lastVisible(document.getElementById('tbody'), '.back2, .back, .cback');
      if (inner) return click(inner);
      var tback = document.getElementById('tback');
      if (visible(tback)) return click(tback);
      return false;
    }

    // 9. Client: any other non-Home tab
    var cOn = document.querySelector('#nav button.on');
    if (cOn && cOn.dataset.t !== 'home') {
      var cHome4 = document.querySelector('#nav button[data-t="home"]');
      if (cHome4) return click(cHome4);
    }

    // 10. Root Home screen
    return false;
  }

  CapApp.addListener('backButton', function () {
    if (handleBack()) {
      lastExit = 0;
      return;
    }
    var now = Date.now();
    if (now - lastExit < 2000) {
      lastExit = 0;
      try { CapApp.exitApp(); } catch (e) { }
    } else {
      lastExit = now;
      showExitToast();
    }
  });
})();
