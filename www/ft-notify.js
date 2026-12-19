// BT Fit Track: Android system notifications via @capacitor/local-notifications (Capacitor 6).
// Enforces single listener registration, deterministic Android notification IDs, and idempotent delivery.
// Falls back cleanly to existing browser notifications / in-app toast when not running in the native Android app.
(function () {
  'use strict';
  var CH_ALERT = 'bt_fit_track_alerts';
  var CH_QUIET = 'bt_fit_track_quiet';
  var SENT_KEY = 'ft_nf_native_sent';
  var MAX_SENT = 1500;
  var cap = window.Capacitor;
  var native = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  var LN = native && cap.Plugins && cap.Plugins.LocalNotifications ? cap.Plugins.LocalNotifications : null;
  var ready = false, permGranted = false, listenerAdded = false, initPromise = null;
  var inFlight = {};

  function hash32(str) {
    var s = String(str || ''), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return (h % 2000000000) + 1;
  }

  function loadSent() {
    try {
      var arr = JSON.parse(localStorage.getItem(SENT_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function hasSent(key) {
    if (!key) return false;
    if (inFlight[key]) return true;
    return loadSent().indexOf(key) > -1;
  }

  function markSent(key) {
    if (!key) return;
    try {
      var arr = loadSent();
      if (arr.indexOf(key) === -1) {
        arr.push(key);
        if (arr.length > MAX_SENT) arr = arr.slice(-MAX_SENT);
        localStorage.setItem(SENT_KEY, JSON.stringify(arr));
      }
    } catch (e) { }
  }

  function enabled() { return !!LN; }

  async function ensureChannels() {
    if (!LN || !cap.getPlatform || cap.getPlatform() !== 'android') return;
    try {
      await LN.createChannel({
        id: CH_ALERT,
        name: 'BT Fit Track Alerts',
        description: 'Workout, check-in, and trainer notifications',
        importance: 5,
        visibility: 1,
        vibration: true
      });
    } catch (e) { }
    try {
      await LN.createChannel({
        id: CH_QUIET,
        name: 'BT Fit Track Quiet Alerts',
        description: 'Silent system notifications',
        importance: 4,
        visibility: 1,
        vibration: false
      });
    } catch (e) { }
  }

  async function checkPerm() {
    if (!LN) return false;
    try {
      var p = await LN.checkPermissions();
      permGranted = !!(p && p.display === 'granted');
      return permGranted;
    } catch (e) { return false; }
  }

  async function requestPermission() {
    if (!LN) return false;
    try {
      var p = await LN.checkPermissions();
      if (p && p.display === 'granted') { permGranted = true; return true; }
      var r = await LN.requestPermissions();
      permGranted = !!(r && r.display === 'granted');
      return permGranted;
    } catch (e) { return false; }
  }

  function init() {
    if (!LN) return Promise.resolve(false);
    if (initPromise) return initPromise;
    initPromise = (async function () {
      await ensureChannels();
      if (!listenerAdded) {
        listenerAdded = true;
        try {
          await LN.addListener('localNotificationActionPerformed', function () {
            try { if (window.tOpenNotifList) window.tOpenNotifList(); } catch (e) { }
          });
        } catch (e) { listenerAdded = false; }
      }
      var ok = await checkPerm();
      if (!ok) {
        try {
          var p = await LN.checkPermissions();
          if (p && (p.display === 'prompt' || p.display === 'prompt-with-rationale')) {
            ok = await requestPermission();
          }
        } catch (e) { }
      }
      ready = true;
      return ok;
    })();
    return initPromise;
  }

  async function send(title, body, opts) {
    if (!LN) return false;
    var dedupeKey = (opts && opts.dedupeKey) ? String(opts.dedupeKey) : '';
    var allowRepeat = !!(opts && opts.allowRepeat);
    if (dedupeKey && !allowRepeat && hasSent(dedupeKey)) return true;
    if (dedupeKey) inFlight[dedupeKey] = 1;
    try {
      if (!ready) await init();
      if (!permGranted && !(await checkPerm())) return false;
      var quiet = !!(opts && opts.quiet);
      var nid = dedupeKey ? hash32(dedupeKey) : hash32(String(title || '') + '|' + String(body || '') + '|' + Date.now());
      await LN.schedule({
        notifications: [{
          id: nid,
          title: String(title || 'BT Fit Track').slice(0, 120),
          body: String(body || '').slice(0, 500),
          channelId: quiet ? CH_QUIET : CH_ALERT,
          autoCancel: true,
          schedule: { at: new Date(Date.now() + 250) },
          extra: Object.assign({ eventKey: dedupeKey || null }, (opts && opts.extra) || {})
        }]
      });
      if (dedupeKey && !allowRepeat) markSent(dedupeKey);
      return true;
    } catch (e) {
      return false;
    } finally {
      if (dedupeKey) delete inFlight[dedupeKey];
    }
  }

  window.FT_NOTIFY = {
    isNative: enabled,
    hasPermission: function () { return permGranted; },
    requestPermission: requestPermission,
    init: init,
    send: send,
    hasSent: hasSent,
    markSent: markSent,
    idForKey: hash32
  };

  if (LN) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }
})();
